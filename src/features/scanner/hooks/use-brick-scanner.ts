import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import type { CatalogCard } from '../../official/types';
import { cleanupAbandonedPhotos, discardCameraPhoto, prepareCardImage, trackCameraPhoto } from '../services/image-preparation';
import { ManualRecognitionEngine, validateManualQuery } from '../services/manual-recognition-engine';
import type { ManualCardQuery, ScannerState } from '../types';

function deadline<T>(task: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('A operação demorou demais. Tente novamente ou identifique manualmente.')), ms);
    task.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

export function useBrickScanner(catalog: readonly CatalogCard[]) {
  const [permission, requestPermission, refreshPermission] = useCameraPermissions();
  const [state, setState] = useState<ScannerState>({ type: 'CameraLoading' });
  const stateRef = useRef(state);
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background' && AppState.currentState !== 'inactive');
  const [flash, setFlash] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);
  const currentCameraKey = useRef(cameraKey);
  currentCameraKey.current = cameraKey;
  const [validation, setValidation] = useState('');
  const [permissionBusy, setPermissionBusy] = useState(false);
  const camera = useRef<CameraView>(null);
  const active = useRef(false);
  const focusRef = useRef(false);
  const epoch = useRef(0);
  const captureLock = useRef(false);
  const permissionLock = useRef(false);
  const externalPicker = useRef(false);
  const owned = useRef(new Set<string>());
  const engine = useRef(new ManualRecognitionEngine()).current;

  useEffect(() => { void cleanupAbandonedPhotos(); }, []);

  const transition = useCallback((next: ScannerState) => { stateRef.current = next; setState(next); }, []);
  const cleanup = useCallback(async () => {
    for (const uri of owned.current) if (await discardCameraPhoto(uri)) owned.current.delete(uri);
  }, []);
  const invalidate = useCallback(() => { epoch.current++; captureLock.current = false; setFlash(false); }, []);

  useFocusEffect(useCallback(() => {
    focusRef.current = true; active.current = AppState.currentState !== 'background' && AppState.currentState !== 'inactive';
    setFocused(true); setCameraKey(value => value + 1); transition({ type: 'CameraLoading' });
    return () => {
      focusRef.current = false; active.current = false; setFocused(false); invalidate();
      transition({ type: 'CameraLoading' }); void cleanup();
    };
  }, [cleanup, invalidate, transition]));

  useEffect(() => {
    const sub = AppState.addEventListener('change', next => {
      const isForeground = next === 'active';
      active.current = focusRef.current && isForeground;
      setForeground(isForeground);
      if (externalPicker.current) return;
      if (!isForeground) { invalidate(); transition({ type: 'CameraLoading' }); void cleanup(); }
      else if (focusRef.current) {
        setCameraKey(value => value + 1);
        void refreshPermission().catch(() => { if (active.current && stateRef.current.type === 'CameraLoading') transition({ type: 'ScannerError', message: 'Não foi possível verificar a permissão. Tente novamente ou identifique manualmente.' }); });
      }
    });
    return () => sub.remove();
  }, [cleanup, invalidate, refreshPermission, transition]);

  useEffect(() => {
    if (stateRef.current.type !== 'CameraLoading' || !active.current) return;
    if (permission && !permission.granted) transition({ type: 'CameraPermissionDenied', canAskAgain: permission.canAskAgain });
  }, [permission, focused, foreground, cameraKey, transition]);

  // A stalled native preview or permission query always has a recoverable exit.
  useEffect(() => {
    if (!focused || !foreground || state.type !== 'CameraLoading') return;
    const timer = setTimeout(() => {
      if (active.current && stateRef.current.type === 'CameraLoading') transition({ type: 'ScannerError', message: 'A câmera não ficou pronta. Tente novamente ou identifique manualmente.' });
    }, 12000);
    return () => clearTimeout(timer);
  }, [focused, foreground, state.type, cameraKey, transition]);

  async function permit() {
    if (permissionLock.current) return;
    permissionLock.current = true; setPermissionBusy(true); setValidation('');
    const operation = epoch.current;
    try {
      if (permission?.canAskAgain === false) await deadline(Linking.openSettings(), 10000);
      else {
        const answer = await deadline(requestPermission(), 30000);
        if (active.current && epoch.current === operation) { transition(answer.granted ? { type: 'CameraLoading' } : { type: 'CameraPermissionDenied', canAskAgain: answer.canAskAgain }); setCameraKey(value => value + 1); }
      }
    } catch { if (active.current && epoch.current === operation) transition({ type: 'ScannerError', message: 'Não foi possível abrir as permissões. Tente novamente ou identifique manualmente.' }); }
    finally { permissionLock.current = false; setPermissionBusy(false); }
  }

  function ready(key: number) {
    if (key === currentCameraKey.current && active.current && stateRef.current.type === 'CameraLoading') transition({ type: 'CameraReady' });
  }
  function cameraError(key: number) {
    if (key !== currentCameraKey.current || !active.current || !['CameraLoading', 'CameraReady', 'Capturing'].includes(stateRef.current.type)) return;
    invalidate(); void cleanup(); transition({ type: 'ScannerError', message: 'Câmera indisponível. Tente novamente ou identifique manualmente.' });
  }
  async function capture() {
    if (!active.current || stateRef.current.type !== 'CameraReady' || captureLock.current || !camera.current) return;
    captureLock.current = true;
    const operation = ++epoch.current;
    let abandoned = false;
    transition({ type: 'Capturing' });
    try {
      const picture = await deadline(camera.current.takePictureAsync({ quality: 0.65, base64: false, exif: false, skipProcessing: false }).then(result => {
        if (result?.uri) {
          const uri = trackCameraPhoto(result.uri);
          owned.current.add(uri);
          if (abandoned || !active.current || epoch.current !== operation) { void discardCameraPhoto(uri).then(removed => { if (removed) owned.current.delete(uri); }); return undefined; }
          return { ...result, uri };
        }
        return result;
      }), 20000);
      if (!picture?.uri) throw new Error('A câmera não retornou uma fotografia.');
      const image = await deadline(prepareCardImage(picture.uri), 10000);
      if (active.current && epoch.current === operation) { setFlash(false); transition({ type: 'ImagePreview', image }); }
    } catch {
      abandoned = true;
      if (active.current && epoch.current === operation) { setFlash(false); void cleanup(); transition({ type: 'ScannerError', message: 'Não foi possível preparar a foto. Tente novamente ou identifique manualmente.' }); }
    } finally { if (epoch.current === operation) captureLock.current = false; }
  }

  async function retake() {
    invalidate(); await cleanup();
    if (!active.current) return;
    setValidation(''); setCameraKey(value => value + 1);
    transition(permission && !permission.granted ? { type: 'CameraPermissionDenied', canAskAgain: permission.canAskAgain } : { type: 'CameraLoading' });
  }
  async function pickImage() {
    if (captureLock.current || !active.current) return;
    captureLock.current = true; externalPicker.current = true;
    const operation = ++epoch.current;
    transition({ type: 'Capturing' });
    try {
      let abandoned = false;
      const result = await deadline(ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.65, exif: false, base64: false }).then(answer => {
        if (abandoned && !answer.canceled) for (const asset of answer.assets) {
          try { const uri = trackCameraPhoto(asset.uri); void discardCameraPhoto(uri); } catch { /* Never delete an unverified source. */ }
        }
        return answer;
      }), 60000).catch(error => { abandoned = true; throw error; });
      if (result.canceled || !result.assets[0]) {
        if (focusRef.current && epoch.current === operation) { setCameraKey(value => value + 1); transition(permission?.granted ? { type: 'CameraLoading' } : { type: 'CameraPermissionDenied', canAskAgain: permission?.canAskAgain ?? true }); }
        return;
      }
      const uri = trackCameraPhoto(result.assets[0].uri); owned.current.add(uri);
      if (!focusRef.current || epoch.current !== operation) { void discardCameraPhoto(uri).then(removed => { if (removed) owned.current.delete(uri); }); return; }
      const image = await deadline(prepareCardImage(uri), 10000);
      if (focusRef.current && epoch.current === operation) transition({ type: 'ImagePreview', image });
    } catch {
      if (focusRef.current && epoch.current === operation) { void cleanup(); transition({ type: 'ScannerError', message: 'Não foi possível importar a imagem. Use JPEG/PNG ou continue manualmente.' }); }
    } finally { externalPicker.current = false; if (epoch.current === operation) captureLock.current = false; }
  }
  function manual() {
    if (captureLock.current) return;
    invalidate(); setValidation('');
    const current = stateRef.current;
    transition({ type: 'ManualIdentification', image: 'image' in current ? current.image : undefined, matches: [] });
  }
  async function usePhoto() {
    const current = stateRef.current;
    if (current.type !== 'ImagePreview') return;
    const operation = epoch.current;
    const result = await engine.recognize(current.image.uri);
    if (!active.current || epoch.current !== operation || stateRef.current.type !== 'ImagePreview') return;
    if (result.status === 'unsupported') transition({ type: 'ManualIdentification', image: current.image, matches: [] });
    else transition({ type: 'ScannerError', message: 'Não foi possível usar esta fotografia. Tente novamente ou identifique manualmente.' });
  }
  function search(query: ManualCardQuery) {
    const error = validateManualQuery(query);
    if (error) { setValidation(error); return; }
    setValidation('');
    const current = stateRef.current;
    const image = 'image' in current ? current.image : undefined;
    try {
      const matches = engine.search(query, catalog);
      transition(matches.length ? { type: 'ManualIdentification', image, matches } : { type: 'IdentificationNotFound', image });
    } catch { setValidation('Não foi possível buscar. Confira os dados e tente novamente.'); }
  }
  function select(cardId: string) {
    const current = stateRef.current;
    if (current.type === 'ManualIdentification' && current.matches.some(card => card.id === cardId)) transition({ ...current, selectedId: cardId });
  }
  function confirm() {
    const current = stateRef.current;
    if (current.type !== 'ManualIdentification' || !current.selectedId) return;
    const result = engine.confirm(current.selectedId, current.matches);
    const card = current.matches.find(item => item.id === current.selectedId);
    if (result.status === 'identified' && card) transition({ type: 'IdentificationResult', card, image: current.image });
  }
  function clearMatches() {
    const current = stateRef.current;
    setValidation('');
    if (current.type === 'ManualIdentification' || current.type === 'IdentificationNotFound') transition({ type: 'ManualIdentification', image: current.image, matches: [] });
  }
  return { state, camera, cameraKey, permission, permissionBusy, focused, foreground, flash, validation,
    cameraVisible: focused && foreground && !!permission?.granted && ['CameraLoading', 'CameraReady', 'Capturing'].includes(state.type),
    permit, ready, cameraError, capture, pickImage, retake, manual, usePhoto, search, select, confirm, clearMatches,
    toggleFlash: () => { if (stateRef.current.type === 'CameraReady') setFlash(value => !value); },
  };
}

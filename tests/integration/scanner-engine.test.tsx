import { act } from '@testing-library/react-native';
import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { AppState, Linking } from 'react-native';
import type { CameraViewProps } from 'expo-camera';
import RootLayout from '../../src/app/_layout';
import TabLayout from '../../src/app/(tabs)/_layout';
import Scanner from '../../src/app/(tabs)/scanner';
import Home from '../../src/app/(tabs)/index';
import Search from '../../src/app/(tabs)/search';
import Collection from '../../src/app/(tabs)/collection';
import Settings from '../../src/app/(tabs)/settings';
import Profile from '../../src/app/(tabs)/profile';
import Details from '../../src/app/card/[id]';
import About from '../../src/app/about';
import Favorites from '../../src/app/favorites';

const mockPhoto = { uri: 'file:///cache/camera.jpg', width: 1200, height: 1600, format: 'jpg' };
let mockPermission = { granted: true, canAskAgain: true, status: 'granted', expires: 'never' };
const mockRequest = jest.fn();
const mockRefresh = jest.fn(async () => mockPermission);
const mockTake = jest.fn();
const mockPrepare = jest.fn();
const mockDiscard = jest.fn(async (uri: string) => Boolean(uri));

jest.mock('expo-camera', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  return {
    CameraView: React.forwardRef<{ takePictureAsync: typeof mockTake }, CameraViewProps>((props, ref) => {
      React.useImperativeHandle(ref, () => ({ takePictureAsync: mockTake }));
      return React.createElement('View', props);
    }),
    useCameraPermissions: () => [mockPermission, mockRequest, mockRefresh],
  };
});
jest.mock('../../src/features/scanner/services/image-preparation', () => ({
  cleanupAbandonedPhotos: async () => {},
  prepareCardImage: (uri: string) => mockPrepare(uri),
  trackCameraPhoto: (uri: string) => uri,
  discardCameraPhoto: (uri: string) => mockDiscard(uri),
}));
jest.mock('../../src/features/library/provider', () => jest.requireActual('../helpers/mock-library'));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../../src/features/search/services/search-history', () => ({ searchHistory: { read: async () => [], remember: async () => {}, clear: async () => {} } }));


beforeEach(() => {
  mockPermission = { granted: true, canAskAgain: true, status: 'granted', expires: 'never' };
  mockRequest.mockReset().mockImplementation(async () => { mockPermission = { ...mockPermission, granted: true, status: 'granted' }; return mockPermission; });
  mockTake.mockReset().mockResolvedValue(mockPhoto);
  mockPrepare.mockReset().mockResolvedValue({ ...mockPhoto, sizeBytes: 1200, mimeType: 'image/jpeg', temporary: true, cropped: false });
  mockDiscard.mockClear(); mockRefresh.mockClear();
});
afterEach(() => { jest.restoreAllMocks(); });

async function openScanner() {
  await renderRouter({ _layout: RootLayout, '(tabs)/_layout': TabLayout, '(tabs)/index': Home, '(tabs)/search': Search, '(tabs)/scanner': Scanner, '(tabs)/collection': Collection, '(tabs)/settings': Settings, '(tabs)/profile': Profile, 'card/[id]': Details, about: About, favorites: Favorites }, { initialUrl: '/scanner' });
}
async function readyCamera() {
  await fireEvent(screen.getByTestId('brick-native-camera'), 'cameraReady');
}
async function identifyMagikarp() {
  await fireEvent.changeText(screen.getByLabelText('Nome do Pokémon'), 'Magikarp');
  await fireEvent.changeText(screen.getByLabelText('Número da carta'), '203');
  await fireEvent.changeText(screen.getByLabelText('Total da coleção'), '193');
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  expect(screen.getByRole('button', { name: 'Confirmar identificação' }).props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: /Selecionar Magikarp/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar identificação' }));
}

test('granted permission waits for native readiness and toggles rear-camera flash', async () => {
  await openScanner();
  expect(screen.getByRole('button', { name: 'Capturar foto' }).props.accessibilityState.disabled).toBe(true);
  expect(screen.getByTestId('brick-native-camera').props.facing).toBe('back');
  await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Ligar flash (se disponível)' }));
  expect(screen.getByTestId('brick-native-camera').props.flash).toBe('on');
  await fireEvent.press(screen.getByRole('button', { name: 'Desligar flash' }));
  expect(screen.getByTestId('brick-native-camera').props.flash).toBe('off');
});

test('denied permission can be requested and does not mount the camera prematurely', async () => {
  mockPermission = { ...mockPermission, granted: false, status: 'denied' };
  await openScanner();
  expect(screen.queryByTestId('brick-native-camera')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Permitir câmera' }));
  expect(mockRequest).toHaveBeenCalledTimes(1);
  expect(await screen.findByTestId('brick-native-camera')).toBeTruthy();
});

test('permanently denied permission offers settings and manual identification', async () => {
  mockPermission = { ...mockPermission, granted: false, status: 'denied', canAskAgain: false };
  const settings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
  await openScanner();
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir configurações' }));
  expect(settings).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  expect(screen.getByLabelText('Nome do Pokémon')).toBeTruthy();
});

test('unavailable camera offers retry and manual recovery', async () => {
  await openScanner();
  await fireEvent(screen.getByTestId('brick-native-camera'), 'mountError', { message: 'native-private-error' });
  expect(screen.getByText(/Câmera indisponível/)).toBeTruthy();
  expect(screen.queryByText('native-private-error')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Tentar câmera novamente' }));
  expect(await screen.findByTestId('brick-native-camera')).toBeTruthy();
});

test('capture previews a local photo, unmounts camera, and retake deletes its temp file', async () => {
  await openScanner(); await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
  expect(await screen.findByRole('button', { name: 'Usar foto' })).toBeTruthy();
  expect(screen.getByLabelText('Fotografia capturada da carta').props.source.uri).toBe(mockPhoto.uri);
  expect(screen.queryByTestId('brick-native-camera')).toBeNull();
  expect(mockTake).toHaveBeenCalledWith(expect.objectContaining({ base64: false, exif: false, skipProcessing: false }));
  await fireEvent.press(screen.getByRole('button', { name: 'Tirar novamente' }));
  expect(mockDiscard).toHaveBeenCalledWith(mockPhoto.uri);
  expect(await screen.findByTestId('brick-native-camera')).toBeTruthy();
});

test('confirmed manual result adds to the actual session collection and opens offline details', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  try {
    await openScanner(); await readyCamera();
    await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Usar foto' }));
    await identifyMagikarp();
    expect(screen.getByText('CONFIRMADA POR VOCÊ')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar à coleção' }));
    expect(screen.getByText('Na coleção: 1')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Ver detalhes' }));
    expect(screen).toHavePathname('/card/sv2-199');
    expect(screen.getByLabelText('Carta Magikarp')).toBeTruthy();
    expect(mockDiscard).toHaveBeenCalledWith(mockPhoto.uri);
    expect(network).not.toHaveBeenCalled();
  } finally { network.mockRestore(); }
});

test('invalid fields and missing matches remain editable without inventing an identification', async () => {
  await openScanner();
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  expect(screen.getByText('Informe um nome ou número para buscar.')).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Nome do Pokémon'), 'Psyduck');
  await fireEvent.changeText(screen.getByLabelText('Número da carta'), '203');
  await fireEvent.changeText(screen.getByLabelText('Total da coleção'), '193');
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  expect(screen.getByText('Carta não encontrada no catálogo disponível')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Confirmar identificação' })).toBeNull();
  await fireEvent.changeText(screen.getByLabelText('Nome do Pokémon'), 'Magikarp');
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  expect(screen.getByRole('button', { name: /Selecionar Magikarp/ })).toBeTruthy();
});

test('capture rejection is recoverable and never displays native sensitive data', async () => {
  mockTake.mockRejectedValue(new Error('sensitive-file-path'));
  await openScanner(); await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
  expect(await screen.findByText(/Não foi possível preparar a foto/)).toBeTruthy();
  expect(screen.queryByText('sensitive-file-path')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  expect(screen.getByLabelText('Nome do Pokémon')).toBeTruthy();
});

test('duplicate capture is blocked and a late result after leaving is discarded', async () => {
  let resolvePhoto: ((value: typeof mockPhoto) => void) | undefined;
  mockTake.mockImplementation(() => new Promise(resolve => { resolvePhoto = resolve; }));
  await openScanner(); await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Capturando foto…' }));
  expect(mockTake).toHaveBeenCalledTimes(1);
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir coleção' }));
  expect(screen.queryByTestId('brick-native-camera')).toBeNull();
  await act(async () => { resolvePhoto?.(mockPhoto); await Promise.resolve(); });
  expect(mockDiscard).toHaveBeenCalledWith(mockPhoto.uri);
  expect(screen.queryByLabelText('Fotografia capturada da carta')).toBeNull();
});

test('backgrounding releases the camera and discards the current photo', async () => {
  const listeners = new Set<(state: import('react-native').AppStateStatus) => void>();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => { listeners.add(listener); return { remove: () => { listeners.delete(listener); } }; });
  await openScanner(); await readyCamera();
  const staleReady = screen.getByTestId('brick-native-camera').props.onCameraReady as () => void;
  await act(() => { for (const listener of listeners) listener('background'); });
  expect(screen.queryByTestId('brick-native-camera')).toBeNull();
  await act(() => { for (const listener of listeners) listener('active'); });
  await screen.findByTestId('brick-native-camera');
  await act(() => staleReady());
  expect(screen.getByRole('button', { name: 'Capturar foto' }).props.accessibilityState.disabled).toBe(true);
  await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
  await screen.findByRole('button', { name: 'Usar foto' });
  await act(() => { for (const listener of listeners) listener('background'); });
  expect(mockDiscard).toHaveBeenCalledWith(mockPhoto.uri);
  expect(screen.queryByLabelText('Fotografia capturada da carta')).toBeNull();
  expect(screen.queryByTestId('brick-native-camera')).toBeNull();
});

test('a failed metadata read discards the file and allows manual recovery', async () => {
  mockPrepare.mockRejectedValue(new Error('private-image-read-error'));
  await openScanner(); await readyCamera();
  await fireEvent.press(screen.getByRole('button', { name: 'Capturar foto' }));
  expect(await screen.findByText(/Não foi possível preparar a foto/)).toBeTruthy();
  expect(mockDiscard).toHaveBeenCalledWith(mockPhoto.uri);
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  expect(screen.getByLabelText('Número da carta')).toBeTruthy();
});

test('editing a query clears the previous candidate selection before confirmation', async () => {
  await openScanner();
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  await fireEvent.changeText(screen.getByLabelText('Nome do Pokémon'), 'Magikarp');
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  await fireEvent.press(screen.getByRole('button', { name: /Selecionar Magikarp/ }));
  expect(screen.getByRole('button', { name: 'Confirmar identificação' }).props.accessibilityState.disabled).toBe(false);
  await fireEvent.changeText(screen.getByLabelText('Número da carta'), '58');
  expect(screen.queryByRole('button', { name: 'Confirmar identificação' })).toBeNull();
  expect(screen.queryByText('CONFIRMADA POR VOCÊ')).toBeNull();
});

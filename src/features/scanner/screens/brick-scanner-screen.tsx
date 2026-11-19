import { useLocalCatalog } from '../../search/hooks/use-local-catalog';
import { useState } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import { CameraView } from 'expo-camera';
import { useRouter } from 'expo-router';
import { BrickBadge, BrickButton, BrickCard, BrickEmptyState, BrickIconButton, BrickInput, BrickLoadingState, ScannerButton } from '../../../shared/ui/brick';
import { colors, radii, spacing } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { DemoFeedback, OfficialPage, ui } from '../../official/components/catalog';
import { ScannerFrame } from '../components/scanner-frame';
import { useBrickScanner } from '../hooks/use-brick-scanner';
import type { ManualCardQuery } from '../types';

export function BrickScannerScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const { snapshot, loading, busy, account, canSaveLocally, changeQuantity } = useLibrary();
  const catalog = useLocalCatalog();
  const scanner = useBrickScanner(catalog.cards);
  const [query, setQuery] = useState<ManualCardQuery>({ name: '', number: '', total: '' });
  const { state } = scanner;
  const image = 'image' in state ? state.image : undefined;
  const manual = state.type === 'ManualIdentification' || state.type === 'IdentificationNotFound';
  const cameraStage = ['CameraLoading', 'CameraReady', 'Capturing', 'CameraPermissionDenied', 'ScannerError'].includes(state.type);
  function edit(key: keyof ManualCardQuery, value: string) {
    setQuery(previous => ({ ...previous, [key]: value }));
    scanner.clearMatches();
  }
  function back() { if (router.canGoBack()) router.back(); else router.replace('/'); }
  return <OfficialPage>
    <View style={ui.row}><BrickIconButton icon="back" label="Voltar" onPress={back} /><Text accessibilityRole="header" accessibilityLabel="BRICK SCANNER" style={ui.subheading}>Scanner</Text><BrickIconButton icon="flash" label={scanner.flash ? 'Desligar flash' : 'Ligar flash (se disponível)'} active={scanner.flash} disabled={state.type !== 'CameraReady'} onPress={scanner.toggleFlash} /></View>

    {cameraStage && <>
      <View style={{ height: Math.max(340, Math.min(height * 0.59, 620)), backgroundColor: colors.surface, borderRadius: 27, overflow: 'hidden' }}>
        {scanner.cameraVisible && <CameraView key={scanner.cameraKey} ref={scanner.camera} testID="brick-native-camera" style={{ flex: 1 }} facing="back" mode="picture" flash={scanner.flash ? 'on' : 'off'} onCameraReady={() => scanner.ready(scanner.cameraKey)} onMountError={() => scanner.cameraError(scanner.cameraKey)} />}
        <ScannerFrame active={scanner.cameraVisible && state.type === 'CameraReady'} />
        <View pointerEvents="none" style={{ position: 'absolute', bottom: spacing.medium, left: spacing.medium, right: spacing.medium, backgroundColor: colors.background, padding: spacing.small, borderRadius: radii.small }}><Text style={[ui.caption, { color: colors.text, textAlign: 'center' }]}>Posicione sua carta na moldura</Text></View>
      </View>
      {state.type === 'CameraLoading' && <BrickLoadingState label="Iniciando câmera…" />}
      {state.type === 'CameraPermissionDenied' && <BrickCard><Text accessibilityRole="header" style={ui.subheading}>Acesso à câmera necessário</Text><Text style={ui.body}>Permita fotografar sua carta ou continue pela identificação manual, sem usar a câmera.</Text><BrickButton label={state.canAskAgain ? 'Permitir câmera' : 'Abrir configurações'} loading={scanner.permissionBusy} onPress={() => void scanner.permit()} /></BrickCard>}
      {state.type === 'ScannerError' && <BrickCard><Text accessibilityRole="alert" style={{ ...ui.body, color: colors.danger }}>{state.message}</Text><BrickButton label="Tentar câmera novamente" secondary onPress={() => void scanner.retake()} /></BrickCard>}
      <View style={{ alignItems: 'center', gap: 10 }}><View style={{ flexDirection: 'row', borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 3 }}><BrickButton label="Auto" secondary disabled /><BrickButton label="Manual" secondary onPress={scanner.manual} /></View><Text style={ui.caption}>Auto indisponível · confirmação manual</Text></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
        <BrickIconButton icon="gallery" label="Selecionar imagem da galeria" disabled={state.type === 'Capturing'} onPress={() => void scanner.pickImage()} />
        <ScannerButton label={state.type === 'Capturing' ? 'Capturando foto…' : 'Capturar foto'} disabled={state.type !== 'CameraReady'} onPress={() => void scanner.capture()} />
        <BrickIconButton icon="collection" label="Abrir coleção" onPress={() => router.push('/collection')} />
      </View>
      {state.type === 'Capturing' && <BrickLoadingState label="Preparando fotografia no aparelho…" />}
      <BrickButton label="Identificar manualmente" secondary disabled={state.type === 'Capturing'} onPress={scanner.manual} />
      <View style={{ alignSelf: 'center' }}><BrickBadge label="●  Modo offline · captura e identificação manual" status="success" /></View>
    </>}

    {state.type === 'ImagePreview' && <>
      <Text accessibilityRole="header" style={ui.heading}>Confira sua fotografia.</Text>
      <Image source={{ uri: state.image.uri }} accessibilityLabel="Fotografia capturada da carta" resizeMode="contain" style={{ width: '100%', height: 340, backgroundColor: colors.surface, borderRadius: radii.large }} onError={() => void scanner.retake()} />
      <Text style={ui.caption}>{state.image.width} × {state.image.height} px · arquivo temporário local. A moldura não recorta nem comprova a presença de uma carta.</Text>
      <BrickButton label="Usar foto" onPress={() => void scanner.usePhoto()} />
      <BrickButton label="Tirar novamente" secondary onPress={() => void scanner.retake()} />
    </>}

    {manual && <>
      {catalog.demonstration && <BrickBadge label="Catálogo demonstrativo local" />}
      <Text accessibilityRole="header" style={ui.heading}>Identificação manual</Text>
      {image && <Image source={{ uri: image.uri }} accessibilityLabel="Sua fotografia para conferência manual" resizeMode="contain" style={{ width: '100%', height: 180 }} />}
      <Text style={ui.body}>Informe o nome, o número e o total impresso da coleção. Números de cartas secretas podem ser maiores que o total.</Text>
      <BrickInput label="Nome do Pokémon" placeholder="Ex.: Magikarp" value={query.name} maxLength={80} onChangeText={value => edit('name', value)} autoCorrect={false} />
      <BrickInput label="Número da carta" placeholder="Ex.: 199" value={query.number} maxLength={4} keyboardType="number-pad" onChangeText={value => edit('number', value)} />
      <BrickInput label="Total da coleção" placeholder="Ex.: 193" value={query.total} maxLength={4} keyboardType="number-pad" onChangeText={value => edit('total', value)} onSubmitEditing={() => scanner.search(query)} />
      {!!scanner.validation && <Text accessibilityRole="alert" style={{ ...ui.body, color: colors.danger }}>{scanner.validation}</Text>}
      <BrickButton label="Buscar no catálogo local" loading={loading} onPress={() => scanner.search(query)} />
      {state.type === 'IdentificationNotFound' && <BrickEmptyState title="Carta não encontrada no catálogo disponível" detail="Revise o nome e a numeração. O catálogo demonstrativo é limitado; uma carta pode ainda não estar cadastrada." />}
      {state.type === 'ManualIdentification' && state.matches.slice(0, 24).map(card => <BrickButton key={card.id} label={`Selecionar ${card.name} · ${card.number} · ${card.set}`} secondary accessibilityState={{ selected: state.selectedId === card.id }} status={state.selectedId === card.id ? 'success' : 'default'} onPress={() => scanner.select(card.id)} />)}
      {state.type === 'ManualIdentification' && state.matches.length > 24 && <><Text style={ui.caption}>Exibindo as primeiras 24 correspondências. Refine os campos ou abra a busca para ver todas.</Text><BrickButton label="Ver todas as correspondências" secondary onPress={() => router.push({ pathname: '/search', params: { q: [query.name, query.number ? query.number + (query.total ? '/' + query.total : '') : ''].filter(Boolean).join(' ') } })} /></>}
      {state.type === 'ManualIdentification' && !!state.matches.length && <BrickButton label="Confirmar identificação" disabled={!state.selectedId} onPress={scanner.confirm} />}
      <BrickButton label={image ? 'Descartar foto e voltar à câmera' : 'Voltar à câmera'} secondary onPress={() => void scanner.retake()} />
    </>}

    {state.type === 'IdentificationResult' && <>
      <BrickBadge label="CONFIRMADA POR VOCÊ" status="success" />
      {image && <Image source={{ uri: image.uri }} accessibilityLabel="Sua fotografia da carta confirmada" resizeMode="contain" style={{ height: 240, width: '100%' }} />}
      <Text accessibilityRole="header" style={ui.heading}>{state.card.name}</Text>
      <BrickCard><Text style={ui.body}>Número: {state.card.number}</Text><Text style={ui.body}>Coleção: {state.card.set}</Text><Text style={ui.caption}>Correspondência escolhida manualmente. Não comprova autenticidade, conservação ou graduação.</Text></BrickCard>
      <BrickButton label="Ver detalhes" onPress={() => router.push({ pathname: '/card/[id]', params: { id: state.card.id, offline: '1' } })} />
      <BrickButton label="Adicionar à coleção" loading={busy} disabled={!(canSaveLocally ?? !!account) || !snapshot?.cards.some(card => card.id === state.card.id) || (snapshot?.collection.find(item => item.cardId === state.card.id)?.quantity ?? 0) >= 999} onPress={() => changeQuantity(state.card.id, 1)} />
      <Text accessibilityLiveRegion="polite" style={ui.body}>Na coleção: {snapshot?.collection.find(item => item.cardId === state.card.id)?.quantity ?? 0}</Text>
      {!account && !canSaveLocally && <BrickButton label="Conectar conta para salvar" secondary onPress={() => router.push('/profile')} />}
      {catalog.demonstration && <Text style={ui.caption}>Catálogo demonstrativo local. As cartas vinculadas podem ser salvas neste aparelho.</Text>}<DemoFeedback /><BrickButton label="Escanear outra carta" secondary onPress={() => void scanner.retake()} />
    </>}
    <Text style={ui.caption}>Sua foto permanece neste aparelho. Ela é temporária e é descartada ao refazer, sair do scanner ou colocar o app em segundo plano.</Text>
  </OfficialPage>;
}

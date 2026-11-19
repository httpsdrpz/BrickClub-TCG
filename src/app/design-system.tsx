import { Redirect, Stack } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../shared/ui/primitives';
import { colors, spacing, typography } from '../shared/ui/theme';
import { brandAssets, BrickBadge, BrickBottomNavigation, BrickButton, BrickCard, BrickCardPreview, BrickEmptyState, BrickHeader, BrickInput, BrickLoadingState, BrickModal, BrickSearchBar, BrickSplashScreen, ScannerButton } from '../shared/ui/brick';

export function DesignSystemGallery() {
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(false);
  const [tab, setTab] = useState('index');
  const [message, setMessage] = useState('Toque nos componentes para experimentar.');
  return <Screen><Stack.Screen options={{ title: 'Design System V1' }} />
    <Text accessibilityRole="header" style={{ ...typography.display, color: colors.text }}>Brick Club · Design System</Text>
    <BrickBadge label="DESENVOLVIMENTO · DADOS DE DEMONSTRAÇÃO" />
    <BrickHeader title="Identidade original" showStar />
    <Text style={{ ...typography.body, color: colors.textSecondary }}>{brandAssets.logo && brandAssets.star ? 'Assets originais configurados.' : 'Assets da marca pendentes. Os espaços abaixo receberão os PNGs originais; nenhuma marca substituta foi criada.'}</Text>
    <Text accessibilityRole="header" style={{ ...typography.heading2, color: colors.text }}>Splash · composição visual</Text>
    <BrickCard><BrickSplashScreen /></BrickCard>
    <Text accessibilityRole="header" style={{ ...typography.heading2, color: colors.text }}>Paleta oficial</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.small }}>{Object.entries(colors).map(([name, value]) => <View key={name} style={{ width: '47%', padding: spacing.medium, borderRadius: 8, borderWidth: 1, borderColor: colors.border, gap: 8 }}><View style={{ backgroundColor: value, height: 32, borderRadius: 4, borderWidth: 1, borderColor: colors.border }} /><Text style={{ ...typography.caption, color: colors.text }}>{name} · {value}</Text></View>)}</View>
    {Object.entries(typography).map(([name, style]) => <Text key={name} style={{ ...style, color: colors.text }}>{name} · Colecione histórias</Text>)}
    <BrickCard elevated><Text style={{ ...typography.heading3, color: colors.text }}>Interações e estados</Text>
      <BrickButton label="Continuar" onPress={() => setMessage('Botão principal acionado.')} />
      <BrickButton label="Secundário" secondary onPress={() => setMessage('Botão secundário acionado.')} />
      <BrickButton label="Indisponível" disabled /><BrickButton label="Processando" loading />
      <BrickButton label="Tentar novamente" status="error" secondary onPress={() => setMessage('Tentativa de demonstração.')} />
      <BrickButton label="Concluído" status="success" secondary onPress={() => setMessage('Sucesso de demonstração.')} />
      <ScannerButton onPress={() => setMessage('Scanner: somente demonstração visual.')} />
      <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: colors.textSecondary }}>{message}</Text>
    </BrickCard>
    <BrickSearchBar value={query} onChangeText={setQuery} onClear={() => setQuery('')} />
    <BrickInput label="Nome da coleção" placeholder="Minha coleção" />
    <BrickInput label="Campo desativado" value="Demonstração" editable={false} />
    <BrickInput label="Erro" status="error" message="Informe um nome para continuar." />
    <BrickInput label="Sucesso" status="success" message="Nome disponível · demonstração" />
    <BrickBadge label="Erro de demonstração" status="error" /><BrickBadge label="Sucesso de demonstração" status="success" />
    <BrickCardPreview title="Carta de demonstração" subtitle="Sem imagem e sem cotação" quantity={2} highlighted onPress={() => setModal(true)} />
    <BrickCardPreview title="Carta indisponível" disabled onPress={() => setMessage('Esta ação não deve ser disparada.')} />
    <BrickEmptyState title="Sua próxima descoberta começa aqui" detail="Exemplo de coleção vazia." action={<BrickButton label="Explorar demonstração" onPress={() => setModal(true)} />} />
    <BrickLoadingState />
    <BrickBottomNavigation items={[{ key: 'index', label: 'Início' }, { key: 'collection', label: 'Coleção' }, { key: 'scanner', label: 'Scanner', scanner: true }, { key: 'profile', label: 'Perfil', disabled: true }]} selected={tab} onSelect={setTab} />
    <BrickButton label="Abrir modal" onPress={() => setModal(true)} />
    <BrickModal visible={modal} title="Sua coleção, seu universo" onClose={() => setModal(false)}><Text style={{ ...typography.body, color: colors.textSecondary }}>Demonstração de modal. Nenhum dado será salvo.</Text><BrickInput label="Exemplo de campo no modal" /></BrickModal>
  </Screen>;
}

export default function DesignSystemRoute() {
  return __DEV__ ? <DesignSystemGallery /> : <Redirect href="/about" />;
}

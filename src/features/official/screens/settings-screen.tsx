import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { BrickBadge, BrickButton, BrickCard, BrickHeader, BrickInput, BrickModal } from '../../../shared/ui/brick';
import { colors } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { DemoFeedback, DemoNotice, OfficialPage, ScreenTitle, SectionTitle, ui } from '../components/catalog';

function PreferenceSwitch({ title, detail, value, onChange }: { title: string; detail: string; value: boolean; onChange: (value: boolean) => void }) {
  return <View style={ui.stack}><View style={ui.row}><Text style={[ui.body, { flex: 1, color: colors.text }]}>{title}</Text><Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ false: colors.border, true: colors.primary }} thumbColor={colors.text} /></View><Text style={ui.caption}>{detail}</Text></View>;
}

export function OfficialSettings() {
  const router = useRouter();
  const library = useLibrary();
  const { snapshot, setPreferences, account, busy, login, logout, reload } = library;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [panel, setPanel] = useState<'privacy' | 'language' | null>(null);
  return <OfficialPage><DemoNotice /><ScreenTitle>Do seu jeito.</ScreenTitle><BrickHeader title="Seu espaço no clube." />
    {!account && <BrickCard><Text style={ui.subheading}>Coleção local ativa</Text><Text style={ui.body}>Suas cartas e favoritos ficam neste aparelho. Conectar uma conta é opcional; os acervos permanecem separados.</Text></BrickCard>}
    {!account ? <BrickCard><Text style={ui.subheading}>{register ? 'Entre para o clube' : 'Sua coleção começa aqui.'}</Text><Text style={ui.body}>Sua coleção local já está disponível. Conecte uma conta apenas para acessar o catálogo e sua coleção salva.</Text><BrickInput label="E-mail" placeholder="seu@email.com" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={email} onChangeText={setEmail} /><BrickInput label="Senha" placeholder="12 a 128 caracteres" secureTextEntry maxLength={128} value={password} onChangeText={setPassword} /><BrickButton label={register ? 'Criar conta' : 'Entrar'} loading={busy} disabled={!email.trim() || password.length < 12} onPress={() => { void login(email.trim(), password, register).then(() => setPassword('')); }} /><BrickButton label={register ? 'Já tenho conta' : 'Criar uma conta'} secondary disabled={busy} onPress={() => setRegister(value => !value)} /></BrickCard> : <BrickCard><Text style={ui.subheading}>{library.displayName}</Text><Text style={ui.body}>{account.email}</Text><BrickBadge label="CONTA CONECTADA" status="success" /><BrickButton label="Sincronizar agora" secondary loading={busy} onPress={reload} /><BrickButton label="Sair da conta" secondary disabled={busy} onPress={() => { void logout(); }} /></BrickCard>}
    <DemoFeedback />
    <SectionTitle>Interface</SectionTitle>
    <BrickCard><PreferenceSwitch title="Cards compactos" detail="Mostre mais cartas por linha quando houver espaço na tela." value={snapshot?.preferences.compact ?? false} onChange={compact => setPreferences({ compact })} /><Text style={ui.caption}>O tema oficial escuro e a escala de texto do aparelho são respeitados.</Text></BrickCard>
    <BrickButton label="Idioma da aplicação: Português (Brasil)" secondary onPress={() => setPanel('language')} />
    <SectionTitle>Notificações</SectionTitle>
    <BrickCard><PreferenceSwitch title="Permitir notificações" detail="Preferência visual nesta demonstração. Nenhuma notificação será enviada." value={snapshot?.preferences.notifications ?? false} onChange={notifications => setPreferences({ notifications })} /><PreferenceSwitch title="Novidades da coleção" detail="Reserve sua preferência para novidades futuras." value={snapshot?.preferences.collectionUpdates ?? false} onChange={collectionUpdates => setPreferences({ collectionUpdates })} /></BrickCard>
    <SectionTitle>Sobre</SectionTitle>
    <BrickButton label="Sobre o aplicativo" secondary onPress={() => router.push('/about')} />
    <BrickButton label="Política de privacidade" secondary onPress={() => setPanel('privacy')} />
    <Text style={ui.caption}>Versão {Constants.expoConfig?.version ?? '0.1.0'}</Text>
    <SectionTitle>Sincronização</SectionTitle>
    <BrickCard><Text style={ui.body}>A coleção utiliza o armazenamento local e a fila de sincronização existentes. Favoritos, lista de interesse e preferências são salvos localmente por conta.</Text></BrickCard>
    <BrickModal visible={panel !== null} title={panel === 'privacy' ? 'Política de privacidade' : 'Idioma da aplicação'} onClose={() => setPanel(null)}>
      {panel === 'privacy' ? <Text style={ui.body}>A política de privacidade ainda está em preparação. Nenhum endereço foi publicado nesta versão. Antes de uma distribuição pública, o documento oficial deverá estar disponível aqui.</Text> : <><BrickBadge label="Português (Brasil) · selecionado" status="success" /><BrickButton label="English — em breve" secondary disabled /><Text style={ui.caption}>Outros idiomas ainda não estão disponíveis.</Text></>}
    </BrickModal>
  </OfficialPage>;
}

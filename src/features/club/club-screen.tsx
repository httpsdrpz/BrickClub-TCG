import { useEffect, useRef, useState } from 'react';
import { AppState, Image, StyleSheet, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as SecureStore from 'expo-secure-store';
import { Action, Body, Heading, Surface } from '../../shared/ui/primitives';
import { changeLocal, loadLocal, pendingCount, request, synchronize, type Card, type Entry, type Session } from './service';

export function ClubScreen() {
  const [session, setSession] = useState<Session>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [register, setRegister] = useState(false);
  const [cards, setCards] = useState<Card[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tab, setTab] = useState('Resumo');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Card>();
  const [message, setMessage] = useState('Sua coleção começa aqui.');
  const [pending, setPending] = useState(0);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const camera = useRef<CameraView>(null);
  const [permission, askPermission] = useCameraPermissions();
  const [photo, setPhoto] = useState<string>();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void run(async () => {
      const saved = await SecureStore.getItemAsync('brickclub.session');
      if (!saved) return;
      const active = JSON.parse(saved) as Session;
      setSession(active);
      const local = await loadLocal(active.user.id);
      setCards(local.cards); setEntries(local.entries);
      setPending(await pendingCount(active.user.id));
      setMessage('Coleção local carregada.');
      try { await sync(active); } catch { setMessage('Coleção local disponível. Conecte-se para sincronizar; se a sessão expirou, entre novamente.'); }
    });
  }, []);

  async function run(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try { await task(); } catch (e) { setMessage(e instanceof Error ? e.message : 'Tente novamente.'); }
    finally { locked.current = false; setBusy(false); }
  }
  async function sync(active: Session) {
    try {
      const data = await synchronize(active);
      setCards(data.cards); setEntries(data.entries); setMessage('Coleção sincronizada.');
    } finally { setPending(await pendingCount(active.user.id)); }
  }
  useEffect(() => {
    if (!session) return;
    const active = session;
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') void run(() => sync(active));
    });
    const interval = setInterval(() => { void run(() => sync(active)); }, 30000);
    return () => { sub.remove(); clearInterval(interval); };
  }, [session]);

  async function authenticate() {
    const active = await request<Session>(register ? '/auth/register' : '/auth/login', undefined, { email, password });
    await SecureStore.setItemAsync('brickclub.session', JSON.stringify(active));
    setSession(active); setPassword('');
    const local = await loadLocal(active.user.id);
    setCards(local.cards); setEntries(local.entries);
    await sync(active);
  }
  async function change(card: Card, delta: number) {
    if (!session) return;
    const next = await changeLocal(session.user.id, card.id, delta);
    setEntries(next); setPending(await pendingCount(session.user.id));
    setMessage('Salvo no aparelho. Sincronizando…');
    try { await sync(session); }
    catch { setMessage('Salvo no aparelho. Sincronização pendente; confira sua conexão ou entre novamente.'); }
  }
  const quantity = (id: string) => entries.find(e => e.cardId === id)?.quantity || 0;
  const tabs = ['Resumo', 'Catálogo', 'Coleção', 'Scanner'];
  const filtered = cards.filter(c => `${c.name} ${c.number} ${c.expansion}`.toLowerCase().includes(query.toLowerCase()) && (tab !== 'Coleção' || quantity(c.id) > 0));
  return <>
    <Body>COLLECT • CONNECT • BRICK CLUB</Body>
    {!session ? <Surface>
      <Heading>{register ? 'Entre para o clube' : 'Sua próxima descoberta'}</Heading>
      <Body>Organize suas cartas Pokémon e leve sua coleção com você.</Body>
      <TextInput style={styles.input} accessibilityLabel="E-mail" placeholder="E-mail" placeholderTextColor="#aaa" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={styles.input} accessibilityLabel="Senha" placeholder="Senha (mínimo 12 caracteres)" placeholderTextColor="#aaa" secureTextEntry value={password} onChangeText={setPassword} />
      {!busy && <Action label={register ? 'Criar conta' : 'Entrar'} onPress={() => void run(authenticate)} />}
      {!busy && <Action label={register ? 'Já tenho conta' : 'Quero criar uma conta'} onPress={() => setRegister(!register)} />}
    </Surface> : <>
      <Body>{session.user.email} • {pending} alteração(ões) pendente(s)</Body>
      {!busy && <Action label="Sincronizar agora" onPress={() => void run(() => sync(session))} />}
      <View style={styles.tabs}>{tabs.map(label => <Action key={label} label={`${tab === label ? '● ' : ''}${label}`} onPress={() => { setTab(label); setSelected(undefined); setQuery(''); setPhoto(undefined); setReady(false); }} />)}</View>
      {tab === 'Resumo' ? <Surface>
        <Heading>Sua coleção, seu legado.</Heading>
        <Body>{entries.reduce((sum, e) => sum + e.quantity, 0)} cartas • {entries.filter(e => e.quantity > 0).length} diferentes</Body>
        <Body>Catálogo inicial: {cards.length} cartas do Base Set. Preços e graduação por IA ainda não estão disponíveis.</Body>
        <Action label="Explorar catálogo" onPress={() => setTab('Catálogo')} />
      </Surface> : <>
        {tab === 'Scanner' && <Surface>
          <Heading>Identificação assistida</Heading>
          <Body>Fotografe e procure pelo nome ou número impresso na carta. Confirme os detalhes antes de adicionar.</Body>
          {!permission?.granted ? <Action label="Permitir câmera" onPress={() => void run(async () => { const p = await askPermission(); if (!p.granted) setMessage('Câmera não autorizada. Você pode buscar a carta abaixo ou permitir nas configurações.'); })} /> : photo ? <>
            <Image source={{ uri: photo }} style={styles.preview} accessibilityLabel="Foto capturada para conferência" />
            <Action label="Tirar outra foto" onPress={() => { setPhoto(undefined); setReady(false); }} />
          </> : <>
            <CameraView ref={camera} style={styles.camera} facing="back" onCameraReady={() => setReady(true)} onMountError={() => setMessage('Não foi possível abrir a câmera. Use a busca manual.')} />
            {ready && !busy && <Action label="Capturar carta" onPress={() => void run(async () => { const result = await camera.current?.takePictureAsync({ quality: 0.6 }); if (result) setPhoto(result.uri); })} />}
          </>}
        </Surface>}
        <TextInput style={styles.input} accessibilityLabel="Buscar cartas" placeholder="Nome, número ou expansão" placeholderTextColor="#aaa" value={query} onChangeText={setQuery} />
        {selected ? <Surface>
          <Image source={{ uri: selected.image }} style={styles.cardImage} accessibilityLabel={selected.name} />
          <Heading>{selected.name}</Heading>
          <Body>#{selected.number} • {selected.expansion} • {selected.rarity}</Body>
          <Body>Na coleção: {quantity(selected.id)}</Body>
          {!busy && <Action label="Adicionar uma carta" onPress={() => void run(() => change(selected, 1))} />}
          {!busy && quantity(selected.id) > 0 && <Action label="Remover uma carta" onPress={() => void run(() => change(selected, -1))} />}
          <Action label="Voltar à lista" onPress={() => setSelected(undefined)} />
        </Surface> : filtered.length ? filtered.map(card => <Surface key={card.id}>
          <Body>{card.name} • #{card.number} • {card.expansion}</Body>
          <Body>{quantity(card.id)} na coleção</Body>
          <Action label={`Ver ${card.name}`} onPress={() => setSelected(card)} />
        </Surface>) : <Body>Nenhuma carta encontrada. Sincronize o catálogo ou ajuste a busca.</Body>}
      </>}
      {!busy && <Action label="Sair da conta" onPress={() => void run(async () => {
        try { await request('/auth/logout', session.token, {}); } catch { /* Local sign-out remains available offline. */ }
        await SecureStore.deleteItemAsync('brickclub.session');
        setSession(undefined); setEntries([]); setCards([]); setSelected(undefined); setPhoto(undefined); setPending(0); setTab('Resumo');
        setMessage('Você saiu. Alterações pendentes ficam neste aparelho para a mesma conta.');
      })} />}
    </>}
    <Body>{busy ? 'Aguarde…' : message}</Body>
  </>;
}
const styles = StyleSheet.create({
  input: { color: '#fff', borderWidth: 1, borderColor: '#555', borderRadius: 12, padding: 16, marginVertical: 8, minHeight: 48 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cardImage: { height: 320, width: '100%', resizeMode: 'contain', marginVertical: 16 },
  camera: { height: 320, borderRadius: 16, marginVertical: 12 },
  preview: { height: 320, width: '100%', resizeMode: 'contain' },
});

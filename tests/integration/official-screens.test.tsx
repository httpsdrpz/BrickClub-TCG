import { fireEvent, screen } from 'expo-router/testing-library';
import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderOfficial } from '../helpers/official-router';

test('search, details, collection and favorites work without server requests', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  try {
    await renderOfficial('/search');
    await fireEvent.changeText(screen.getByLabelText('Buscar cartas'), '203/193');
    await fireEvent.press(await screen.findByRole('button', { name: 'Magikarp, 0 cópias' }));
    expect(screen).toHavePathname('/card/sv2-199');
    expect(screen.getByText('Cotação indisponível')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Adicionar à coleção' }));
    expect(screen.getByText('Na sua coleção: 1 cópia')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Favoritar carta' }));
    expect(screen.getByRole('button', { name: 'Remover dos favoritos' })).toBeTruthy();
    // Back is tested through the native router helper rather than creating another provider.
    await act(() => router.back());
    await fireEvent.press(screen.getByRole('tab', { name: 'Coleção' }));
    expect(screen.getByText('1 cópias · 1 cartas únicas')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Visualizar em lista' }));
    expect(screen.getByRole('button', { name: 'Magikarp, 1 cópia' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Favoritos (1)' }));
    expect(screen).toHavePathname('/favorites');
    expect(screen.getByRole('button', { name: 'Magikarp, 1 cópia' })).toBeTruthy();
    expect(network).not.toHaveBeenCalled();
  } finally { network.mockRestore(); }
});

test('combined rarity and language filters produce the empty state', async () => {
  await renderOfficial('/search');
  await fireEvent.press(screen.getByRole('button', { name: 'Filtros' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Raridade: Comum' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'Idioma da carta: PT' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Aplicar filtros' }));
  expect(await screen.findByText('Nenhuma carta encontrada no catálogo local.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca e filtros' }));
  expect(await screen.findByRole('button', { name: 'Pikachu, 0 cópias' })).toBeTruthy();
});

test('invalid pasted collection search stays recoverable without crashing the screen', async () => {
  await renderOfficial('/collection');
  await fireEvent.changeText(screen.getByLabelText('Filtrar coleção'), 'x'.repeat(1000));
  expect(screen.getByText('Não foi possível filtrar a coleção.')).toBeTruthy();
  expect(screen.queryByText('Aplicativo indisponível')).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca e filtros' }));
  expect(screen.getByLabelText('Filtrar coleção').props.value).toBe('');
  expect(screen.queryByText('Não foi possível filtrar a coleção.')).toBeNull();
});

test('scanner manually identifies a local card without camera access', async () => {
  await renderOfficial('/scanner');
  await fireEvent.press(screen.getByRole('button', { name: 'Identificar manualmente' }));
  await fireEvent.changeText(screen.getByLabelText('Número da carta'), '203');
  await fireEvent.changeText(screen.getByLabelText('Total da coleção'), '193');
  await fireEvent.press(screen.getByRole('button', { name: 'Buscar no catálogo local' }));
  await fireEvent.press(screen.getByRole('button', { name: /Selecionar Magikarp/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Confirmar identificação' }));
  expect(screen.getByRole('header', { name: 'Magikarp' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Ver detalhes' }));
  expect(screen).toHavePathname('/card/sv2-199');
  expect(screen.getByLabelText('Carta Magikarp')).toBeTruthy();
});

test('settings expose UI-only preferences and privacy content without a fabricated link', async () => {
  await renderOfficial('/settings');
  await fireEvent(screen.getByRole('switch', { name: 'Cards compactos' }), 'valueChange', true);
  expect(screen.getByRole('switch', { name: 'Cards compactos' }).props.value).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Política de privacidade' }));
  expect(screen.getByText(/A política de privacidade ainda está em preparação/)).toBeTruthy();
});

import { fireEvent, screen } from 'expo-router/testing-library';
import { renderOfficial } from '../helpers/official-router';

test.each([
  ['/', /ESCANEIE/],
  ['/collection', 'Minha Coleção'],
  ['/scanner', 'BRICK SCANNER'],
  ['/search', 'Encontre sua próxima carta.'],
  ['/settings', 'Do seu jeito.'],
])('opens the real tab at %s without a connected account', async (path, title) => {
  await renderOfficial(path as string);
  expect(screen.getByRole('header', { name: title })).toBeTruthy();
  expect(screen).toHavePathname(path as string);
});

test('shared bottom navigation opens Collection and Scanner without replacing routes', async () => {
  await renderOfficial();
  await fireEvent.press(screen.getByRole('tab', { name: 'Coleção' }));
  expect(screen).toHavePathname('/collection');
  expect(screen.getByRole('tab', { name: 'Coleção' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('tab', { name: 'Scanner' }));
  expect(screen).toHavePathname('/scanner');
});

test('previous profile links resolve to settings without an extra visible tab', async () => {
  await renderOfficial('/profile');
  expect(screen.getByRole('header', { name: 'Do seu jeito.' })).toBeTruthy();
  expect(screen).toHavePathname('/profile');
  expect(screen.getAllByRole('tab')).toHaveLength(5);
});

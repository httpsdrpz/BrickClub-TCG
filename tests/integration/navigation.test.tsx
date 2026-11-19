import { fireEvent, screen } from 'expo-router/testing-library';
import { renderOfficial } from '../helpers/official-router';

test('opens About from Home', async () => {
  await renderOfficial();
  expect(screen.getByRole('header', { name: /ESCANEIE/ })).toBeTruthy();

  await fireEvent.press(screen.getByRole('button', { name: 'Sobre o aplicativo' }));

  expect(await screen.findByRole('header', { name: 'Sobre' })).toBeTruthy();
  expect(screen).toHavePathname('/about');
});

test('development gallery is reachable through About and keeps its modal interactive', async () => {
  await renderOfficial();
  await fireEvent.press(screen.getByRole('button', { name: 'Sobre o aplicativo' }));
  await fireEvent.press(screen.getByText('Abrir Design System (desenvolvimento)'));
  expect(screen).toHavePathname('/design-system');
  expect(screen.getByRole('header', { name: 'Brick Club · Design System' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Abrir modal' }));
  expect(screen.getByRole('header', { name: 'Sua coleção, seu universo' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
  expect(screen.queryByRole('header', { name: 'Sua coleção, seu universo' })).toBeNull();
});


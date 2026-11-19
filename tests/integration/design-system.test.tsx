import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { BrickButton, BrickInput, BrickModal, BrickSearchBar, BrickLogo, BrickStar, BrickCardPreview, BrickBottomNavigation, brandAssets } from '../../src/shared/ui/brick';

jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

test('loading and disabled buttons do not trigger actions', async () => {
  const onPress = jest.fn();
  await render(<><BrickButton label="Salvar" onPress={onPress} loading /><BrickButton label="Remover" disabled onPress={onPress} /></>);
  expect(screen.getByRole('button', { name: 'Salvar' }).props.accessibilityState.busy).toBe(true);
  await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Remover' }));
  expect(onPress).not.toHaveBeenCalled();
});

test('original PNG logo is used without tint or a replacement wordmark', async () => {
  const logo = { uri: 'file:///approved-original-logo.png' };
  const star = { uri: 'file:///approved-original-star.png' };
  await render(<><BrickLogo source={logo} /><BrickStar source={star} /></>);
  expect(screen.getByLabelText('BRICK CLUB®').props.source).toEqual(logo);
  expect(screen.getByLabelText('BRICK CLUB®').props.tintColor).toBeUndefined();
  expect(screen.queryByText('Logo original pendente')).toBeNull();
});

test('disabled navigation stays inert and exposes the current tab', async () => {
  const onSelect = jest.fn();
  await render(<BrickBottomNavigation items={[{ key: 'index', label: 'Início' }, { key: 'profile', label: 'Perfil', disabled: true }]} selected="index" onSelect={onSelect} />);
  expect(screen.getByRole('tab', { name: 'Início' }).props.accessibilityState.selected).toBe(true);
  await fireEvent.press(screen.getByRole('tab', { name: 'Perfil' }));
  expect(onSelect).not.toHaveBeenCalled();
});

test('card image failure has a readable fallback and preserves its action', async () => {
  const onPress = jest.fn();
  await render(<BrickCardPreview title="Pikachu" source={{ uri: 'file:///missing-card.png' }} onPress={onPress} quantity={2} />);
  await fireEvent(screen.getByLabelText('Carta Pikachu'), 'error');
  expect(screen.getByText('Imagem indisponível')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Pikachu, 2 cópias' }));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('modal responds to Android back and accessibility escape', async () => {
  const onClose = jest.fn();
  await render(<BrickModal visible title="Revisão" onClose={onClose}><Text>Conteúdo</Text></BrickModal>);
  await fireEvent(screen.getByTestId('brick-modal'), 'requestClose');
  await fireEvent(screen.getByTestId('brick-modal'), 'accessibilityEscape');
  expect(onClose).toHaveBeenCalledTimes(2);
});

test('search forwards typing and exposes clear action', async () => {
  const onChangeText = jest.fn(); const onClear = jest.fn();
  await render(<BrickSearchBar value="Pika" onChangeText={onChangeText} onClear={onClear} />);
  await fireEvent.changeText(screen.getByLabelText('Buscar cartas'), 'Pikachu');
  await fireEvent.press(screen.getByRole('button', { name: 'Limpar busca' }));
  expect(onChangeText).toHaveBeenCalledWith('Pikachu'); expect(onClear).toHaveBeenCalledTimes(1);
});

test('input exposes validation feedback', async () => {
  await render(<BrickInput label="Coleção" status="error" message="Informe um nome" />);
  expect(screen.getByLabelText('Coleção').props.accessibilityHint).toBe('Informe um nome');
  expect(screen.getByText('Informe um nome')).toBeTruthy();
});

test('missing original assets never generate a substitute logo or star', async () => {
  expect(brandAssets).toEqual({});
  await render(<><BrickLogo /><BrickStar /></>);
  expect(screen.getByText('Logo original pendente')).toBeTruthy();
  expect(screen.queryByLabelText('BRICK CLUB®')).toBeNull();
});

test('modal can be dismissed with its visible close action', async () => {
  const onClose = jest.fn();
  await render(<BrickModal visible title="Demonstração" onClose={onClose}><BrickInput label="Nome" /></BrickModal>);
  await fireEvent.press(screen.getByRole('button', { name: 'Fechar' }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

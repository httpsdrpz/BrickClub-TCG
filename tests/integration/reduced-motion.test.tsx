import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, Text } from 'react-native';
import { LoadingSkeleton, ScannerButton, useReducedMotion } from '../../src/shared/ui/brick';

afterEach(() => { jest.restoreAllMocks(); });

function MotionPreference() {
  return <Text>{useReducedMotion() ? 'Movimento reduzido' : 'Movimento permitido'}</Text>;
}

test('responds to preference changes and removes its listener on unmount', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  let listener: ((value: boolean) => void) | undefined;
  const remove = jest.fn();
  jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((event, handler) => {
    if (event === 'reduceMotionChanged') listener = handler as (value: boolean) => void;
    return { remove };
  });
  const view = await render(<MotionPreference />);
  expect(await screen.findByText('Movimento permitido')).toBeTruthy();
  await act(() => { listener?.(true); });
  expect(screen.getByText('Movimento reduzido')).toBeTruthy();
  await view.unmount();
  expect(remove).toHaveBeenCalledTimes(1);
});

test('does not start skeleton or scanner loops with reduced motion enabled', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const loop = jest.spyOn(Animated, 'loop');
  await render(<><LoadingSkeleton /><ScannerButton pulse onPress={jest.fn()} /></>);
  expect(loop).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Abrir scanner' })).toBeTruthy();
});

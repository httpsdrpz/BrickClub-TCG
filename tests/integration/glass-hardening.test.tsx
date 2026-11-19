import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, AppState, Text } from 'react-native';
import { BrickGlassProvider, BrickGlassSurface, BrickGlassCard, BrickGlassButton } from '../../src/shared/ui/brick/glass';
import { ScannerFrame } from '../../src/features/scanner/components/scanner-frame';
afterEach(()=>jest.restoreAllMocks());
test('nested surfaces and cards do not allocate extra blur; background and reduced transparency use fallback',async()=>{
 jest.spyOn(AccessibilityInfo,'isReduceMotionEnabled').mockResolvedValue(false);jest.spyOn(AccessibilityInfo,'isReduceTransparencyEnabled').mockResolvedValue(false);
 const handlers=new Map<string,(value:boolean)=>void>();jest.spyOn(AccessibilityInfo,'addEventListener').mockImplementation((event,handler)=>{handlers.set(event,handler as (value:boolean)=>void);return {remove:()=>handlers.delete(event)};});
 let state:((value:import('react-native').AppStateStatus)=>void)|undefined;const removed=jest.fn();jest.spyOn(AppState,'addEventListener').mockImplementation((_event,handler)=>{state=handler;return {remove:removed};});
 const view=await render(<BrickGlassProvider><BrickGlassSurface><Text>Outer</Text><BrickGlassSurface><Text>Inner</Text></BrickGlassSurface></BrickGlassSurface><BrickGlassCard><Text>Card</Text></BrickGlassCard></BrickGlassProvider>);
 await act(()=>state?.('active'));
 await waitFor(()=>expect(screen.getAllByTestId('brick-native-blur')).toHaveLength(1));
 await act(()=>state?.('background'));expect(screen.queryAllByTestId('brick-native-blur')).toHaveLength(0);
 await act(()=>state?.('active'));expect(screen.getAllByTestId('brick-native-blur')).toHaveLength(1);
 await act(()=>handlers.get('reduceTransparencyChanged')?.(true));expect(screen.queryAllByTestId('brick-native-blur')).toHaveLength(0);
 await view.unmount();expect(removed).toHaveBeenCalledTimes(1);expect(handlers.size).toBe(0);
});
test('scanner line starts only when active and stops when permission/loading/background disables it',async()=>{
 jest.spyOn(AccessibilityInfo,'isReduceMotionEnabled').mockResolvedValue(false);const start=jest.fn();const stop=jest.fn();const loop=jest.spyOn(Animated,'loop').mockReturnValue({start,stop,reset:jest.fn()} as ReturnType<typeof Animated.loop>);
 const view=await render(<ScannerFrame active={false}/>);expect(loop).not.toHaveBeenCalled();await view.rerender(<ScannerFrame active/>);expect(start).toHaveBeenCalledTimes(1);await view.rerender(<ScannerFrame active={false}/>);expect(stop).toHaveBeenCalledTimes(1);await view.unmount();
});
test('reduced motion disables new press springs while preserving button actions',async()=>{
 jest.spyOn(AccessibilityInfo,'isReduceMotionEnabled').mockResolvedValue(true);const spring=jest.spyOn(Animated,'spring');const onPress=jest.fn();await render(<BrickGlassProvider><BrickGlassButton label="Salvar localmente" onPress={onPress}/></BrickGlassProvider>);await fireEvent(screen.getByRole('button',{name:'Salvar localmente'}),'pressIn');await fireEvent.press(screen.getByRole('button',{name:'Salvar localmente'}));expect(spring).not.toHaveBeenCalled();expect(onPress).toHaveBeenCalledTimes(1);
});

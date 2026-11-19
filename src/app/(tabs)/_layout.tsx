import { Tabs } from 'expo-router';
import { BrickBottomNavigation, BrickIcon, BrickLogo } from '../../shared/ui/brick';
import { colors } from '../../shared/ui/theme';
export function BottomNavigation() {
  return <Tabs screenOptions={{ headerShown: false, headerTitle: () => <BrickLogo />, headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text, headerShadowVisible: false, sceneStyle: { backgroundColor: colors.background } }}
    tabBar={({ state, emitter, navigateToTab, descriptors }) => state.routes[state.index]?.name === 'scanner' ? null : <BrickBottomNavigation
      items={state.routes.filter(route => route.name !== 'profile').map(route => ({
        key: route.key,
        label: descriptors[route.key]?.options.title ?? route.name,
        accessibilityLabel: descriptors[route.key]?.options.tabBarAccessibilityLabel,
        scanner: route.name === 'scanner',
        icon: <BrickIcon name={route.name} color={(state.routes[state.index]?.key === route.key || (state.routes[state.index]?.name === 'profile' && route.name === 'settings')) ? colors.primary : colors.textSecondary} />,
      }))}
      selected={(state.routes[state.index]?.name === 'profile' ? state.routes.find(route => route.name === 'settings')?.key : state.routes[state.index]?.key) ?? ''}
      onSelect={key => {
        const route = state.routes.find(item => item.key === key);
        if (!route) return;
        const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
        if (state.routes[state.index]?.key !== key && !event.defaultPrevented) navigateToTab(key);
      }}
      onLongPress={key => { emitter.emit({ type: 'tabLongPress', target: key }); }}
    />}
  >
    <Tabs.Screen name="index" options={{ title: 'Home' }} />
    <Tabs.Screen name="search" options={{ title: 'Buscar' }} />
    <Tabs.Screen name="scanner" options={{ title: 'Scanner' }} />
    <Tabs.Screen name="collection" options={{ title: 'Coleção' }} />
    <Tabs.Screen name="settings" options={{ title: 'Perfil' }} />
    <Tabs.Screen name="profile" options={{ title: 'Ajustes' }} />
  </Tabs>;
}
export default BottomNavigation;

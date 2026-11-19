import { renderRouter } from 'expo-router/testing-library';
import RootLayout from '../../src/app/_layout';
import TabLayout from '../../src/app/(tabs)/_layout';
import Home from '../../src/app/(tabs)/index';
import Collection from '../../src/app/(tabs)/collection';
import Scanner from '../../src/app/(tabs)/scanner';
import Search from '../../src/app/(tabs)/search';
import Profile from '../../src/app/(tabs)/profile';
import Settings from '../../src/app/(tabs)/settings';
import Favorites from '../../src/app/favorites';
import Card from '../../src/app/card/[id]';
import About from '../../src/app/about';
import DesignSystem from '../../src/app/design-system';

jest.mock('expo-camera', () => ({ CameraView: 'CameraView', useCameraPermissions: () => [{ granted: false, canAskAgain: true, status: 'undetermined' }, jest.fn(), jest.fn().mockResolvedValue({ granted: false, canAskAgain: true })] }));
jest.mock('../../src/features/library/provider', () => jest.requireActual('./mock-library'));
jest.mock('expo-font', () => ({ useFonts: () => [true, null] }));
jest.mock('../../src/features/search/services/search-history', () => ({ searchHistory: { read: async () => [], remember: async () => {}, clear: async () => {} } }));


export function renderOfficial(initialUrl = '/') {
  return renderRouter({
    _layout: RootLayout,
    '(tabs)/_layout': TabLayout,
    '(tabs)/index': Home,
    '(tabs)/collection': Collection,
    '(tabs)/scanner': Scanner,
    '(tabs)/search': Search,
    '(tabs)/profile': Profile,
    '(tabs)/settings': Settings,
    favorites: Favorites,
    'card/[id]': Card,
    about: About,
    'design-system': DesignSystem,
  }, { initialUrl });
}

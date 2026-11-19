import { useRouter } from 'expo-router';

import { Action, Heading, Screen } from '../../shared/ui/primitives';
import { ClubScreen } from '../club/club-screen';

export function HomeScreen() {
  const router = useRouter();
  return (
    <Screen>
      <Heading>BrickClub TCG</Heading>
      <ClubScreen />
      <Action label="Sobre o aplicativo" onPress={() => router.push('/about')} />
    </Screen>
  );
}


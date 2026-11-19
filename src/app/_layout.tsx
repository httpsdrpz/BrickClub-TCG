import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { cleanupAbandonedPhotos } from '../features/scanner/services/image-preparation';

import { userMessage } from '../shared/errors';
import { Action, Body, Heading, Screen } from '../shared/ui/primitives';
import { theme } from '../shared/ui/theme';
import { BrickGlassProvider, useReducedMotion } from '../shared/ui/brick';
import { LibraryProvider } from '../features/library/provider';
import { useFonts } from 'expo-font';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { ArchivoBlack_400Regular } from '@expo-google-fonts/archivo-black';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <Screen>
      <Heading>Aplicativo indisponível</Heading>
      <Body>{userMessage(error)}</Body>
      <Action label="Tentar novamente" onPress={() => void retry()} />
    </Screen>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const timer=setTimeout(()=>{void cleanupAbandonedPhotos();},1000);
    return ()=>clearTimeout(timer);
  }, []);
  const reducedMotion = useReducedMotion();
  const [fontsLoaded, fontError] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, ArchivoBlack_400Regular });
  if (!fontsLoaded && !fontError) return null;

  return (
    <BrickGlassProvider><LibraryProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{
        headerStyle: { backgroundColor: theme.color.background },
        headerTintColor: theme.color.accent,
        contentStyle: { backgroundColor: theme.color.background },
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="card/[id]" options={{ headerShown: false, title: 'A carta', animation: reducedMotion ? 'none' : 'fade' }} />
        <Stack.Screen name="about" options={{ title: 'Sobre' }} />
        <Stack.Screen name="favorites" options={{ title: 'Favoritos', animation: reducedMotion ? 'none' : 'fade' }} />
      </Stack>
    </LibraryProvider></BrickGlassProvider>
  );
}


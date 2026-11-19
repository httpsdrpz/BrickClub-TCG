import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { theme } from './theme';
import { BrickButton, BrickCard } from './brick/components';

export function Screen({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.screen} edges={['bottom', 'left', 'right']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>{children}</ScrollView>
    </SafeAreaView>
  );
}

export function Heading({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="header" style={styles.heading}>{children}</Text>;
}

export function Body({ children }: { children: ReactNode }) {
  return <Text style={styles.body}>{children}</Text>;
}

export function Surface({ children }: { children: ReactNode }) {
  return <BrickCard>{children}</BrickCard>;
}

export function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return <BrickButton label={label} onPress={onPress} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.color.background },
  content: { padding: theme.space.large, gap: theme.space.medium, maxWidth: theme.layout.contentMaxWidth, width: '100%', alignSelf: 'center' },
  heading: { ...theme.typography.display, color: theme.color.text },
  body: { ...theme.typography.body, color: theme.color.muted },
});


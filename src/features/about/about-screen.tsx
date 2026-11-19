import { Link } from 'expo-router';
import { Body, Heading, Screen } from '../../shared/ui/primitives';
import { spacing, colors, typography } from '../../shared/ui/theme';

export function AboutScreen() {
  return (
    <Screen>
      <Heading>Sobre</Heading>
      <Body>O BrickClub TCG está sendo desenvolvido para consultar cartas Pokémon, inclusive offline.</Body>
    {__DEV__ && <Link href="/design-system" style={{ ...typography.body, color: colors.primary, paddingVertical: spacing.medium }}>Abrir Design System (desenvolvimento)</Link>}
    </Screen>
  );
}


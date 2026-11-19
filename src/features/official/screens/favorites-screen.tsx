import { useRouter } from 'expo-router';
import { BrickButton } from '../../../shared/ui/brick';
import { useLibrary } from '../../library/provider';
import { CatalogState, DemoNotice, OfficialPage, ScreenTitle } from '../components/catalog';

export function OfficialFavorites() {
  const router = useRouter();
  const { snapshot } = useLibrary();
  const cards = snapshot?.cards.filter(card => snapshot.favorites.includes(card.id)) ?? [];
  return <OfficialPage><DemoNotice /><ScreenTitle>Seus favoritos.</ScreenTitle>
    <CatalogState cards={cards} emptyTitle="Guarde suas próximas descobertas." emptyDetail="Toque em favoritar nos detalhes de uma carta para encontrá-la aqui." action={<BrickButton label="Explorar cartas" onPress={() => router.push('/search')} />} />
  </OfficialPage>;
}

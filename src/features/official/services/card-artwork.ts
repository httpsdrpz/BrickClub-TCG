import art5 from '../../../../assets/cards/sv1-245.png';
import art4 from '../../../../assets/cards/base1-2.png';
import art3 from '../../../../assets/cards/sv3pt5-205.png';
import art2 from '../../../../assets/cards/sv2-199.png';
import art1 from '../../../../assets/cards/base1-58.png';
import art0 from '../../../../assets/cards/base1-4.png';
import type { ImageSourcePropType } from 'react-native';
import type { CatalogCard } from '../types';
// Reference art is bundled from the exact image URLs already present in the demo catalog.
const artwork: Record<string, {url:string;source:ImageSourcePropType}> = {
 'base1-4':{url:'https://images.pokemontcg.io/base1/4.png',source:art0},
 'base1-58':{url:'https://images.pokemontcg.io/base1/58.png',source:art1},
 'sv2-199':{url:'https://images.pokemontcg.io/sv2/203.png',source:art2},
 'sv3pt5-205':{url:'https://images.pokemontcg.io/sv3pt5/205.png',source:art3},
 'base1-2':{url:'https://images.pokemontcg.io/base1/2.png',source:art4},
 'sv1-245':{url:'https://images.pokemontcg.io/sv1/245.png',source:art5},
};
export function localCardArtwork(card: Pick<CatalogCard,'id'|'image'>): ImageSourcePropType | undefined {
 const item=artwork[card.id];
 if(item?.url===card.image)return item.source;
 return /^(file|asset):/i.test(card.image)?{uri:card.image}:undefined;
}
export function cardArtwork(card: Pick<CatalogCard,'id'|'image'> & Partial<Pick<CatalogCard,'name'>>): ImageSourcePropType {
 if(card.name === 'Magikarp' && card.image === 'https://images.pokemontcg.io/sv2/199.png') return {uri:''};
 return localCardArtwork(card) ?? {uri:card.image};
}
export function hasReferenceArtwork(card: Pick<CatalogCard,'id'|'image'>) { return artwork[card.id]?.url === card.image; }

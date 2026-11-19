import type { CatalogCard } from '../types';

// Centralized sample catalog. No price or sales data is invented.
export const demoCatalog: readonly CatalogCard[] = [
  { id: 'base1-4', name: 'Charizard', number: '4/102', set: 'Base Set', rarity: 'Rara Holo', language: 'EN', image: 'https://images.pokemontcg.io/base1/4.png', description: 'Uma das cartas clássicas do Base Set. Confira sempre a edição e o estado de conservação da sua cópia.' },
  { id: 'base1-58', name: 'Pikachu', number: '58/102', set: 'Base Set', rarity: 'Comum', language: 'EN', image: 'https://images.pokemontcg.io/base1/58.png', description: 'Um clássico para começar a explorar o universo do colecionismo.' },
  { id: 'sv2-199', name: 'Magikarp', number: '203/193', set: 'Evoluções em Paldea', rarity: 'Ilustração Rara', language: 'PT', image: 'https://images.pokemontcg.io/sv2/203.png', description: 'Entrada demonstrativa para explorar a busca por numeração completa e cartas de ilustração.' },
  { id: 'sv3pt5-205', name: 'Mew ex', number: '205/165', set: '151', rarity: 'Hiper Rara', language: 'PT', image: 'https://images.pokemontcg.io/sv3pt5/205.png', description: 'Explore a coleção 151 e organize suas próximas descobertas.' },
  { id: 'base1-2', name: 'Blastoise', number: '2/102', set: 'Base Set', rarity: 'Rara Holo', language: 'EN', image: 'https://images.pokemontcg.io/base1/2.png', description: 'Uma carta clássica para conhecer a apresentação de detalhes do acervo.' },
  { id: 'sv1-245', name: 'Gardevoir ex', number: '245/198', set: 'Escarlate e Violeta', rarity: 'Ilustração Especial', language: 'PT', image: 'https://images.pokemontcg.io/sv1/245.png', description: 'Organize suas cartas de ilustração com filtros de coleção, raridade e idioma.' },
];

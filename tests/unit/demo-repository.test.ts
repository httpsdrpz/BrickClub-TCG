import { demoCatalog } from '../../src/features/official/mocks/catalog';
import { createDemoRepository, emptyFilters, filterCards } from '../../src/features/official/services/demo-repository';

test('full collector numbers match the denominator and filters combine', () => {
  expect(filterCards(demoCatalog, { ...emptyFilters, query: '203/193' }).map(card => card.name)).toEqual(['Magikarp']);
  expect(filterCards(demoCatalog, { ...emptyFilters, query: '199/102' })).toEqual([]);
  expect(filterCards(demoCatalog, { ...emptyFilters, query: '199', language: 'EN' })).toEqual([]);
  expect(filterCards(demoCatalog, { ...emptyFilters, query: 'evolucoes', language: 'PT', rarity: 'Ilustração Rara' }).map(card => card.name)).toEqual(['Magikarp']);
});

test('collection, favorites and recent cards share an isolated in-memory repository', async () => {
  const repo = createDemoRepository();
  const other = createDemoRepository();
  repo.changeQuantity('base1-58', 1);
  repo.changeQuantity('base1-58', 1);
  repo.toggleFavorite('base1-58');
  repo.recordView('base1-4');
  repo.recordView('base1-58');
  repo.recordView('base1-4');
  const data = await repo.read();
  expect(data.collection).toEqual([{ cardId: 'base1-58', quantity: 2 }]);
  expect(data.favorites).toEqual(['base1-58']);
  expect(data.recent).toEqual(['base1-4', 'base1-58']);
  expect((await other.read()).collection).toEqual([]);
  repo.changeQuantity('base1-58', -1);
  repo.changeQuantity('base1-58', -1);
  repo.changeQuantity('base1-58', -1);
  repo.toggleFavorite('base1-58');
  expect((await repo.read()).collection).toEqual([]);
  expect((await repo.read()).favorites).toEqual([]);
  expect(() => repo.changeQuantity('missing', 1)).toThrow('Carta não encontrada.');
});

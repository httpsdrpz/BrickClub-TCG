import { demoCatalog } from '../../src/features/official/mocks/catalog';
import { ManualRecognitionEngine, validateManualQuery } from '../../src/features/scanner/services/manual-recognition-engine';

test('the initial engine never claims automatic image recognition', async () => {
  const engine = new ManualRecognitionEngine();
  expect((await engine.recognize('file:///cache/camera.jpg')).status).toBe('unsupported');
  expect((await engine.recognize('https://example.test/card.jpg')).status).toBe('error');
});

test('name and both numeric fields must match, including secret rares', () => {
  const engine = new ManualRecognitionEngine();
  expect(engine.search({ name: 'magikarp', number: '0203', total: '0193' }, demoCatalog).map(card => card.id)).toEqual(['sv2-199']);
  expect(engine.search({ name: 'Psyduck', number: '199', total: '193' }, demoCatalog)).toEqual([]);
  expect(engine.search({ name: '', number: '199', total: '102' }, demoCatalog)).toEqual([]);
  expect(engine.confirm('sv2-199', [])).toEqual(expect.objectContaining({ status: 'not_found' }));
  expect(engine.confirm('sv2-199', engine.search({ name: 'Magikarp', number: '', total: '' }, demoCatalog))).toEqual({ status: 'identified', cardId: 'sv2-199', method: 'manual' });
});

test.each([
  { name: '', number: '', total: '' },
  { name: 'x'.repeat(81), number: '', total: '' },
  { name: 'Pika\nchu', number: '', total: '' },
  { name: '', number: '1.9', total: '193' },
  { name: '', number: '-1', total: '193' },
  { name: '', number: '0', total: '193' },
])('invalid query is rejected: %j', query => {
  expect(validateManualQuery(query)).toBeDefined();
});

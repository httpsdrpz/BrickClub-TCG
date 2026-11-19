import { demoCatalog } from '../../src/features/official/mocks/catalog';
import { cardArtwork, localCardArtwork } from '../../src/features/official/services/card-artwork';
test('all six existing demo cards have bundled offline reference art',()=>{for(const card of demoCatalog)expect(localCardArtwork(card)).toBeDefined();});
test('a language variant with another explicit image is never replaced by shared ID alone',()=>{expect(localCardArtwork({...demoCatalog[0]!,image:'file:///different-pt.png'})).toEqual({uri:'file:///different-pt.png'});expect(localCardArtwork({...demoCatalog[0]!,image:'https://example.test/pt.png'})).toBeUndefined();});
test('incorrect legacy Fletchinder artwork is not shown as Magikarp',()=>{expect(cardArtwork({id:'sv2-199',name:'Magikarp',image:'https://images.pokemontcg.io/sv2/199.png'})).toEqual({uri:''});expect(demoCatalog.find(card=>card.name==='Magikarp')!.number).toBe('203/193');});

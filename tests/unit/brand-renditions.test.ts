import { approvedBrandRenditions, resolveBrandRendition } from '../../src/shared/ui/brick/brand-renditions';

afterEach(() => {
  approvedBrandRenditions.wordmark = {};
  approvedBrandRenditions.tcg = {};
  approvedBrandRenditions.symbol = {};
});

test('unapproved reference crops are never used as the default brand', () => {
  expect(resolveBrandRendition('tcg', 'white', 1024)).toBeUndefined();
  expect(resolveBrandRendition('symbol', 'orange', 512)).toBeUndefined();
});

test('selects the correct lockup and color without substituting another variant', () => {
  const white = { uri: 'file:///approved/tcg-white-1024.png' };
  const black = { uri: 'file:///approved/tcg-black-1024.png' };
  approvedBrandRenditions.tcg = { white: { 1024: white }, black: { 1024: black } };
  expect(resolveBrandRendition('tcg', 'black', 1024)).toEqual(black);
  expect(resolveBrandRendition('tcg', 'white', 1024)).toEqual(white);
  expect(resolveBrandRendition('wordmark', 'white', 1024)).toBeUndefined();
  expect(resolveBrandRendition('tcg', 'orange', 1024)).toBeUndefined();
});

test('may downscale a larger approved asset but never enlarges a smaller asset', () => {
  const large = { uri: 'file:///approved/symbol-orange-2048.png' };
  approvedBrandRenditions.symbol = { orange: { 2048: large } };
  expect(resolveBrandRendition('symbol', 'orange', 512)).toEqual(large);
  approvedBrandRenditions.symbol = { orange: { 512: { uri: 'file:///approved/symbol-orange-512.png' } } };
  expect(resolveBrandRendition('symbol', 'orange', 1024)).toBeUndefined();
});

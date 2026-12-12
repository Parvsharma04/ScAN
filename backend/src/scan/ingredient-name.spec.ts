import { parsePackageQuantity, suggestIngredientName } from './ingredient-name';

describe('suggestIngredientName', () => {
  it('maps product names to plain ingredients', () => {
    expect(suggestIngredientName('Amul Pasteurised Butter 100g')).toBe(
      'Butter',
    );
  });

  it('never matches part of a word', () => {
    expect(suggestIngredientName('Eggplant')).not.toBe('Eggs');
  });
});

describe('parsePackageQuantity', () => {
  it('reads package sizes into our units', () => {
    expect(parsePackageQuantity('500 g')).toEqual({ quantity: 500, unit: 'g' });
    expect(parsePackageQuantity('1.5 L')).toEqual({ quantity: 1.5, unit: 'l' });
    expect(parsePackageQuantity('1kg')).toEqual({ quantity: 1, unit: 'kg' });
    expect(parsePackageQuantity(undefined)).toEqual({
      quantity: 1,
      unit: 'pcs',
    });
  });
});

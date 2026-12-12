import { parseQuantity } from './shopping.service';

describe('parseQuantity', () => {
  it('reads numbers and units from free text', () => {
    expect(parseQuantity('2')).toEqual({ quantity: 2, unit: 'pcs' });
    expect(parseQuantity('500 g')).toEqual({ quantity: 500, unit: 'g' });
    expect(parseQuantity('1.5kg')).toEqual({ quantity: 1.5, unit: 'kg' });
    expect(parseQuantity('a dozen')).toEqual({ quantity: 1, unit: 'pcs' });
    expect(parseQuantity(null)).toEqual({ quantity: 1, unit: 'pcs' });
  });
});

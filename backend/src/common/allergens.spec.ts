import { findConflicts } from './allergens';

describe('findConflicts', () => {
  it('flags allergens by whole word, including plurals', () => {
    expect(findConflicts(['2 eggs', 'flour'], ['eggs'])).toHaveLength(1);
    expect(findConflicts(['roasted peanuts'], ['peanuts'])).toHaveLength(1);
  });

  it('does not confuse look-alike foods', () => {
    expect(findConflicts(['eggplant'], ['eggs'])).toEqual([]);
    expect(findConflicts(['peanut butter'], ['dairy'])).toEqual([]);
    expect(findConflicts(['coconut milk'], ['dairy'])).toEqual([]);
  });

  it('applies diet rules', () => {
    expect(findConflicts(['chicken breast'], [], 'vegetarian')).toHaveLength(1);
    expect(findConflicts(['egg'], [], 'vegetarian')).toHaveLength(1);
    expect(findConflicts(['egg'], [], 'eggetarian')).toEqual([]);
    expect(findConflicts(['paneer'], [], 'vegan')).toHaveLength(1);
    expect(findConflicts(['salmon'], [], 'pescatarian')).toEqual([]);
    expect(findConflicts(['tofu', 'rice'], [], 'vegan')).toEqual([]);
  });
});

import {
  findPantryMatch,
  ingredientMatches,
  isStaple,
  isUseSoon,
} from './ingredients';

describe('ingredientMatches', () => {
  it('matches plurals and extra describing words', () => {
    expect(ingredientMatches('tomatoes', 'Tomato')).toBe(true);
    expect(ingredientMatches('chopped onion', 'Onion')).toBe(true);
    expect(ingredientMatches('milk', 'Toned Milk')).toBe(true);
  });

  it('does not match a different food sharing a word', () => {
    expect(ingredientMatches('peanut butter', 'Butter')).toBe(false);
    expect(ingredientMatches('coconut milk', 'Milk')).toBe(false);
    expect(ingredientMatches('eggplant', 'Eggs')).toBe(false);
    expect(ingredientMatches('bread crumbs', 'Bread')).toBe(false);
    expect(ingredientMatches('chicken broth', 'Chicken')).toBe(false);
  });

  it('finds the matching pantry item', () => {
    const pantry = [{ ingredientName: 'Rice' }, { ingredientName: 'Egg' }];
    expect(findPantryMatch('2 eggs', pantry)?.ingredientName).toBe('Egg');
    expect(findPantryMatch('pasta', pantry)).toBeUndefined();
  });
});

describe('helpers', () => {
  it('treats salt, oil and water as always available', () => {
    expect(isStaple('salt')).toBe(true);
    expect(isStaple('olive oil')).toBe(true);
    expect(isStaple('butter')).toBe(false);
  });

  it('marks items expiring within 7 days as use soon', () => {
    const today = new Date('2025-01-10T12:00:00Z');
    expect(isUseSoon(new Date('2025-01-12'), today)).toBe(true);
    expect(isUseSoon(new Date('2025-02-12'), today)).toBe(false);
    expect(isUseSoon(null, today)).toBe(false);
  });
});

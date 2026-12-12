import { parseJsonObject, toDraft } from './recipe.service';

describe('recipe parsing', () => {
  it('reads JSON wrapped in code fences', () => {
    expect(parseJsonObject('```json\n{"recipes":[]}\n```')).toEqual({
      recipes: [],
    });
  });

  it('cleans up a recipe and strips step numbers', () => {
    const draft = toDraft({
      name: 'Egg Fried Rice',
      ingredients: [{ name: 'rice', amount: '1 cup' }, 'egg'],
      steps: ['1. Cook rice', 'Step 2: Fry egg'],
      prepTime: '10',
      mealType: 'Snacks',
      difficulty: 'weird',
    });
    expect(draft).toMatchObject({
      name: 'Egg Fried Rice',
      ingredients: [
        { name: 'rice', amount: '1 cup' },
        { name: 'egg', amount: '' },
      ],
      steps: ['Cook rice', 'Fry egg'],
      prepTime: 10,
      mealType: 'snack',
      difficulty: 'medium',
    });
  });

  it('rejects recipes without ingredients or steps', () => {
    expect(
      toDraft({ name: 'Nothing', ingredients: [], steps: ['x'] }),
    ).toBeNull();
    expect(toDraft('nope')).toBeNull();
  });
});

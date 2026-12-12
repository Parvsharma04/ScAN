import { create } from 'zustand';

interface CookingState {
  /** Current step per recipe, so leaving and coming back keeps your place. */
  steps: Record<string, number>;
  setStep: (recipeId: string, step: number) => void;
  reset: (recipeId: string) => void;
}

export const useCooking = create<CookingState>((set) => ({
  steps: {},
  setStep: (recipeId, step) => set((s) => ({ steps: { ...s.steps, [recipeId]: step } })),
  reset: (recipeId) =>
    set((s) => {
      const { [recipeId]: _removed, ...rest } = s.steps;
      return { steps: rest };
    }),
}));

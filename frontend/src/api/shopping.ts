import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { PANTRY_KEY } from './pantry';
import { request } from './client';
import type { ShoppingItem } from './types';

export const shoppingApi = {
  list: () => request<{ items: ShoppingItem[] }>('/shopping').then((r) => r.items),
  add: (name: string, quantity?: string) =>
    request<ShoppingItem>('/shopping/items', { method: 'POST', body: { name, ...(quantity ? { quantity } : {}) } }),
  addMany: (names: string[]) =>
    request<{ items: ShoppingItem[] }>('/shopping/items/bulk', { method: 'POST', body: { names } }),
  update: (id: string, changes: { name?: string; quantity?: string; checked?: boolean }) =>
    request<ShoppingItem>(`/shopping/items/${id}`, { method: 'PATCH', body: changes }),
  remove: (id: string) => request<ShoppingItem>(`/shopping/items/${id}`, { method: 'DELETE' }),
  clearChecked: () => request<{ removed: number }>('/shopping/checked', { method: 'DELETE' }),
  moveCheckedToPantry: () => request<{ moved: number }>('/shopping/checked/to-pantry', { method: 'POST' }),
};

export const SHOPPING_KEY = ['shopping'];

export function useShoppingList() {
  return useQuery({ queryKey: SHOPPING_KEY, queryFn: shoppingApi.list });
}

function useInvalidate(...keys: string[][]): () => void {
  const queryClient = useQueryClient();
  return () => keys.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
}

export function useAddShoppingItem() {
  const onSuccess = useInvalidate(SHOPPING_KEY);
  return useMutation({
    mutationFn: ({ name, quantity }: { name: string; quantity?: string }) => shoppingApi.add(name, quantity),
    onSuccess,
  });
}

export function useAddMissingToList() {
  const onSuccess = useInvalidate(SHOPPING_KEY);
  return useMutation({ mutationFn: shoppingApi.addMany, onSuccess });
}

/** Ticking is optimistic so the checkbox responds instantly. */
export function useToggleShoppingItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, checked }: { id: string; checked: boolean }) => shoppingApi.update(id, { checked }),
    onMutate: async ({ id, checked }) => {
      await queryClient.cancelQueries({ queryKey: SHOPPING_KEY });
      const previous = queryClient.getQueryData<ShoppingItem[]>(SHOPPING_KEY);
      queryClient.setQueryData<ShoppingItem[]>(SHOPPING_KEY, (items) =>
        items?.map((item) => (item.id === id ? { ...item, checked } : item)),
      );
      return { previous };
    },
    onError: (_error, _vars, context) => queryClient.setQueryData(SHOPPING_KEY, context?.previous),
    onSettled: () => queryClient.invalidateQueries({ queryKey: SHOPPING_KEY }),
  });
}

export function useRemoveShoppingItem() {
  const onSuccess = useInvalidate(SHOPPING_KEY);
  return useMutation({ mutationFn: shoppingApi.remove, onSuccess });
}

export function useClearChecked() {
  const onSuccess = useInvalidate(SHOPPING_KEY);
  return useMutation({ mutationFn: shoppingApi.clearChecked, onSuccess });
}

export function useMoveCheckedToPantry() {
  const onSuccess = useInvalidate(SHOPPING_KEY, PANTRY_KEY, ['recipes']);
  return useMutation({ mutationFn: shoppingApi.moveCheckedToPantry, onSuccess });
}

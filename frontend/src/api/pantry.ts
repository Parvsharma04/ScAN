import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from './client';
import type { NewPantryItem, PantryItem } from './types';

export const pantryApi = {
  list: () => request<PantryItem[]>('/pantry'),
  add: (item: NewPantryItem) => request<PantryItem>('/pantry', { method: 'POST', body: item }),
  update: (id: string, changes: Partial<NewPantryItem>) =>
    request<PantryItem>(`/pantry/${id}`, { method: 'PATCH', body: changes }),
  remove: (id: string) => request<PantryItem>(`/pantry/${id}`, { method: 'DELETE' }),
};

export const PANTRY_KEY = ['pantry'];

export function usePantry() {
  return useQuery({ queryKey: PANTRY_KEY, queryFn: pantryApi.list });
}

/** After any pantry change: refresh the list, and recipes (have/missing depends on it). */
function useRefreshAfterChange(): () => void {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: PANTRY_KEY });
    void queryClient.invalidateQueries({ queryKey: ['recipes'] });
  };
}

export function useAddPantryItem() {
  const onSuccess = useRefreshAfterChange();
  return useMutation({ mutationFn: pantryApi.add, onSuccess });
}

export function useUpdatePantryItem() {
  const onSuccess = useRefreshAfterChange();
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Partial<NewPantryItem> }) =>
      pantryApi.update(id, changes),
    onSuccess,
  });
}

export function useRemovePantryItem() {
  const onSuccess = useRefreshAfterChange();
  return useMutation({ mutationFn: pantryApi.remove, onSuccess });
}

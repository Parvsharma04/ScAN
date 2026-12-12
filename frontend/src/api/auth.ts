import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '../stores/session';
import { request } from './client';
import type { AuthResponse, User } from './types';

export interface Credentials {
  email: string;
  password: string;
  name?: string;
}

export interface PreferencesUpdate {
  name?: string;
  diet?: string;
  allergies?: string[];
  cuisinePreference?: string[];
  householdSize?: number;
  onboardingComplete?: boolean;
}

export const authApi = {
  guest: () => request<AuthResponse>('/auth/guest', { method: 'POST', anonymous: true }),
  login: (body: Credentials) => request<AuthResponse>('/auth/login', { method: 'POST', body, anonymous: true }),
  register: (body: Credentials) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body, anonymous: true }),
  upgrade: (body: Credentials) => request<AuthResponse>('/auth/upgrade', { method: 'POST', body }),
  me: () => request<User>('/auth/me'),
  updatePreferences: (body: PreferencesUpdate) =>
    request<User>('/auth/preferences', { method: 'PATCH', body }),
  deleteAccount: () => request<{ deleted: boolean }>('/auth/me', { method: 'DELETE' }),
};

/** The signed-in user's profile. Also keeps the session store in sync. */
export function useMe() {
  const token = useSession((s) => s.token);
  const setUser = useSession((s) => s.setUser);
  return useQuery({
    queryKey: ['me', token],
    enabled: !!token,
    queryFn: async () => {
      const user = await authApi.me();
      setUser(user);
      return user;
    },
  });
}

export function useUpdatePreferences() {
  const queryClient = useQueryClient();
  const setUser = useSession((s) => s.setUser);
  return useMutation({
    mutationFn: authApi.updatePreferences,
    onSuccess: (user) => {
      setUser(user);
      queryClient.setQueryData(['me', useSession.getState().token], user);
      // Diet and allergies change which recipes are safe.
      void queryClient.invalidateQueries({ queryKey: ['recipes'] });
    },
  });
}

import { create } from 'zustand';
import { apiService } from '../services/api-service';

export interface User {
    id: string;
    email: string;
    name: string;
}

export interface AuthState {
    isAuthenticated: boolean;
    isLoading: boolean;
    isInitialized: boolean;
    error: string | null;
    user: User | null;
}

export interface AuthActions {
    checkAuthStatus: () => Promise<void>;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string, name: string) => Promise<void>;
    logout: () => Promise<void>;
    clearError: () => void;
}

export const useAuthStore = create<AuthState & AuthActions>((set) => ({
    // Initial state
    isAuthenticated: false,
    isLoading: true,
    isInitialized: false,
    error: null,
    user: null,

    // Check if user is already authenticated
    checkAuthStatus: async () => {
        try {
            const isAuth = await apiService.isAuthenticated();
            if (isAuth) {
                try {
                    const userData = await apiService.getMe();
                    set({
                        isAuthenticated: true,
                        isLoading: false,
                        isInitialized: true,
                        user: userData as unknown as User,
                    });
                } catch {
                    // Token might be expired but exists
                    set({
                        isAuthenticated: true,
                        isLoading: false,
                        isInitialized: true,
                    });
                }
            } else {
                set({
                    isAuthenticated: false,
                    isLoading: false,
                    isInitialized: true,
                });
            }
        } catch {
            set({
                isAuthenticated: false,
                isLoading: false,
                isInitialized: true,
            });
        }
    },

    // Login
    login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        try {
            const result = await apiService.login({ email, password });
            set({
                isAuthenticated: true,
                isLoading: false,
                user: result.user as unknown as User,
            });
        } catch (e) {
            set({
                isLoading: false,
                error: e instanceof Error ? e.message : 'Login failed',
            });
            throw e;
        }
    },

    // Register
    register: async (email: string, password: string, name: string) => {
        set({ isLoading: true, error: null });
        try {
            const result = await apiService.register({ email, password, name });
            set({
                isAuthenticated: true,
                isLoading: false,
                user: result.user as unknown as User,
            });
        } catch (e) {
            set({
                isLoading: false,
                error: e instanceof Error ? e.message : 'Registration failed',
            });
            throw e;
        }
    },

    // Logout
    logout: async () => {
        await apiService.logout();
        set({
            isAuthenticated: false,
            isLoading: false,
            user: null,
            error: null,
        });
    },

    // Clear error
    clearError: () => set({ error: null }),
}));

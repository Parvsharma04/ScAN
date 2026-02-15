import { create } from 'zustand';
import { apiService } from '../services/api-service';

export interface User {
    id: string;
    email: string;
    name: string;
    diet?: string | null;
    allergies?: string[];
    cuisinePreference?: string[];
    ethnicity?: string | null;
    cookingSkill?: string | null;
    householdSize?: number;
    healthGoals?: string[];
    budgetPreference?: string | null;
    maxCookTime?: number | null;
    onboardingComplete?: boolean;
}

export interface UserPreferences {
    diet?: string;
    allergies?: string[];
    cuisinePreference?: string[];
    ethnicity?: string;
    cookingSkill?: string;
    householdSize?: number;
    healthGoals?: string[];
    budgetPreference?: string;
    maxCookTime?: number;
    onboardingComplete?: boolean;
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
    updatePreferences: (prefs: UserPreferences) => Promise<void>;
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

    // Update preferences
    updatePreferences: async (prefs: UserPreferences) => {
        set({ isLoading: true, error: null });
        try {
            const updatedUser = await apiService.updatePreferences(prefs);
            set({
                isLoading: false,
                user: updatedUser as unknown as User,
            });
        } catch (e) {
            set({
                isLoading: false,
                error: e instanceof Error ? e.message : 'Failed to update preferences',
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


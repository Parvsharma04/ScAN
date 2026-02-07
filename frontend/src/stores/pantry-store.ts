import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/api-service';
import { GroceryItem, groceryItemFromJson, getDaysSinceAdded } from '../types/grocery-item';
import { STORAGE_KEYS } from '../config/app-config';

export interface PantryState {
    items: GroceryItem[];
    isLoading: boolean;
    error: string | null;
}

export interface PantryInsights {
    totalItems: number;
    runningLowCount: number;
    freshItemsCount: number;
    categoryDistribution: Record<string, number>;
}

export interface PantryActions {
    syncWithBackend: () => Promise<void>;
    addItem: (item: GroceryItem, source?: 'scan' | 'manual') => Promise<void>;
    updateItem: (itemId: string, quantityChange: number, action: 'consume' | 'adjust' | 'expire') => Promise<void>;
    removeItem: (itemId: string) => Promise<void>;
    markAsUsed: (itemId: string) => Promise<void>;
    getItemsByCategory: (category: string) => GroceryItem[];
    getInsights: () => PantryInsights;
}

export const usePantryStore = create<PantryState & PantryActions>((set, get) => ({
    // Initial state
    items: [],
    isLoading: false,
    error: null,

    // Sync with backend
    syncWithBackend: async () => {
        set({ isLoading: true, error: null });
        try {
            const items = await apiService.getPantry();
            // Filter out used items
            const activeItems = items.filter(item => !item.isUsed);

            // Cache locally
            await AsyncStorage.setItem(STORAGE_KEYS.PANTRY_CACHE, JSON.stringify(activeItems));

            set({ items: activeItems, isLoading: false });
        } catch (e) {
            // Try to load from cache on error
            try {
                const cached = await AsyncStorage.getItem(STORAGE_KEYS.PANTRY_CACHE);
                if (cached) {
                    const cachedItems = JSON.parse(cached).map((item: Record<string, unknown>) => ({
                        ...groceryItemFromJson(item),
                        addedDate: new Date(item.addedDate as string),
                    }));
                    set({ items: cachedItems, isLoading: false });
                } else {
                    set({ isLoading: false, error: e instanceof Error ? e.message : 'Sync failed' });
                }
            } catch {
                set({ isLoading: false, error: 'Failed to load pantry' });
            }
        }
    },

    // Add item
    addItem: async (item: GroceryItem, source: 'scan' | 'manual' = 'scan') => {
        try {
            await apiService.addToPantry({
                ingredientName: item.name,
                quantity: item.quantity,
                unit: item.unit,
                expiryDate: null,
                source,
                confidence: item.confidence ?? 0.8,
                barcode: item.barcode,
                brand: undefined, // Brand comes from API response in scan flow
                imageUrl: item.imageUrl,
            });
            // Sync to get server-created item
            await get().syncWithBackend();
        } catch (e) {
            // Fallback to local storage
            const currentItems = get().items;
            set({ items: [...currentItems, item] });
            throw e;
        }
    },

    // Update item
    updateItem: async (itemId: string, quantityChange: number, action: 'consume' | 'adjust' | 'expire') => {
        try {
            await apiService.updatePantryItem({ itemId, quantityChange, action });
            await get().syncWithBackend();
        } catch (e) {
            // Optimistic update locally
            const currentItems = get().items;
            set({
                items: currentItems.map(item =>
                    item.id === itemId
                        ? { ...item, quantity: Math.max(0, item.quantity + quantityChange) }
                        : item
                ),
            });
            throw e;
        }
    },

    // Remove item
    removeItem: async (itemId: string) => {
        try {
            await apiService.removePantryItem(itemId);
            await get().syncWithBackend();
        } catch (e) {
            // Optimistic delete locally
            const currentItems = get().items;
            set({ items: currentItems.filter(item => item.id !== itemId) });
            throw e;
        }
    },

    // Mark as used (consume all)
    markAsUsed: async (itemId: string) => {
        try {
            await apiService.updatePantryItem({ itemId, quantityChange: -1, action: 'consume' });
            await get().syncWithBackend();
        } catch (e) {
            // Optimistic delete locally
            const currentItems = get().items;
            set({ items: currentItems.filter(item => item.id !== itemId) });
            throw e;
        }
    },

    // Get items by category
    getItemsByCategory: (category: string) => {
        return get().items.filter(item => item.category === category);
    },

    // Get insights
    getInsights: () => {
        const items = get().items;
        const categoryDistribution: Record<string, number> = {};

        for (const item of items) {
            const category = item.category ?? 'Other';
            categoryDistribution[category] = (categoryDistribution[category] ?? 0) + 1;
        }

        return {
            totalItems: items.length,
            runningLowCount: items.filter(item => getDaysSinceAdded(item) > 5).length,
            freshItemsCount: items.filter(item => item.freshness === 'fresh').length,
            categoryDistribution,
        };
    },
}));

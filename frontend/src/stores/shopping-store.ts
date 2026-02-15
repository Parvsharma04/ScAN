import { create } from 'zustand';
import { apiService } from '../services/api-service';

export interface ShoppingItem {
    id: string;
    name: string;
    quantity?: string;
    unit?: string;
    checked: boolean;
    category?: string;
}

export interface ShoppingListState {
    items: ShoppingItem[];
    isLoading: boolean;
    error: string | null;
}

export interface ShoppingListActions {
    loadShoppingList: () => Promise<void>;
    addItem: (name: string, quantity?: string, unit?: string, category?: string) => Promise<void>;
    addItems: (items: { name: string; quantity?: string; unit?: string; category?: string }[]) => Promise<void>;
    updateItem: (itemId: string, updates: Partial<ShoppingItem>) => Promise<void>;
    toggleItemCheck: (itemId: string) => Promise<void>;
    removeItem: (itemId: string) => Promise<void>;
    clearCheckedItems: () => Promise<void>;
}

export const useShoppingStore = create<ShoppingListState & ShoppingListActions>((set, get) => ({
    items: [],
    isLoading: false,
    error: null,

    loadShoppingList: async () => {
        set({ isLoading: true, error: null });
        try {
            const response = await apiService.getShoppingList();
            if (response && response.items) {
                set({ items: response.items as ShoppingItem[] });
            }
        } catch (error) {
            set({ error: (error as Error).message });
        } finally {
            set({ isLoading: false });
        }
    },

    addItem: async (name, quantity, unit, category) => {
        try {
            // Optimistic update
            const tempId = 'temp-' + Date.now();
            const newItem: ShoppingItem = { id: tempId, name, quantity, unit, checked: false, category };
            set((state) => ({ items: [newItem, ...state.items] }));

            await apiService.addShoppingItem({ name, quantity, unit, category });
            await get().loadShoppingList(); // Reload to get real ID
        } catch (error) {
            // Revert on error could be implemented here
            set({ error: (error as Error).message });
            get().loadShoppingList(); // Sync with server
        }
    },

    addItems: async (items) => {
        try {
            // Optimistic update
            const newItems: ShoppingItem[] = items.map((item, index) => ({
                id: `temp-${Date.now()}-${index}`,
                name: item.name,
                quantity: item.quantity,
                unit: item.unit,
                category: item.category,
                checked: false,
            }));

            set((state) => ({ items: [...newItems, ...state.items] }));

            // Execute all adds in parallel
            await Promise.all(items.map(item =>
                apiService.addShoppingItem({
                    name: item.name,
                    quantity: item.quantity,
                    unit: item.unit,
                    category: item.category
                })
            ));

            await get().loadShoppingList();
        } catch (error) {
            set({ error: (error as Error).message });
            get().loadShoppingList();
        }
    },

    updateItem: async (itemId, updates) => {
        try {
            // Optimistic update
            set((state) => ({
                items: state.items.map((item) =>
                    item.id === itemId ? { ...item, ...updates } : item
                ),
            }));

            await apiService.updateShoppingItem(itemId, updates);
        } catch (error) {
            set({ error: (error as Error).message });
            get().loadShoppingList();
        }
    },

    toggleItemCheck: async (itemId) => {
        const item = get().items.find((i) => i.id === itemId);
        if (!item) return;

        await get().updateItem(itemId, { checked: !item.checked });
    },

    removeItem: async (itemId) => {
        try {
            // Optimistic update
            set((state) => ({
                items: state.items.filter((item) => item.id !== itemId),
            }));

            await apiService.removeShoppingItem(itemId);
        } catch (error) {
            set({ error: (error as Error).message });
            get().loadShoppingList();
        }
    },

    clearCheckedItems: async () => {
        try {
            // Optimistic update
            set((state) => ({
                items: state.items.filter((item) => !item.checked),
            }));

            await apiService.clearCheckedShoppingItems();
        } catch (error) {
            set({ error: (error as Error).message });
            get().loadShoppingList();
        }
    },
}));

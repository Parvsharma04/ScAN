import { useCallback } from 'react';
import { useFocusEffect } from 'expo-router';
import { create } from 'zustand';

interface ToastState {
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  /** Increases on every show, so a new toast restarts the hide timer. */
  id: number;
  /** Distance from the bottom of the window, so the toast sits above the focused screen's buttons. */
  offset: { owner: object; value: number } | null;
  show: (message: string, action?: { label: string; onPress: () => void }) => void;
  hide: () => void;
}

/** One short message at a time at the bottom of the screen, optionally with "Undo". */
export const useToast = create<ToastState>((set) => ({
  message: null,
  id: 0,
  offset: null,
  show: (message, action) =>
    set((s) => ({ message, actionLabel: action?.label, onAction: action?.onPress, id: s.id + 1 })),
  hide: () => set({ message: null, actionLabel: undefined, onAction: undefined }),
}));

/** Shortcut usable outside React components. */
export const showToast = (message: string, action?: { label: string; onPress: () => void }): void =>
  useToast.getState().show(message, action);

/** Keeps the toast above this screen's bottom buttons while the screen is focused. */
export function useToastOffset(value: number): void {
  useFocusEffect(
    useCallback(() => {
      const owner = {};
      useToast.setState({ offset: { owner, value } });
      return () => {
        if (useToast.getState().offset?.owner === owner) useToast.setState({ offset: null });
      };
    }, [value]),
  );
}

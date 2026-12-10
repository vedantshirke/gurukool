/** One short message at the bottom of the screen (results of sheets, sends). UI state only. */
import { create } from 'zustand';

export type ToastAction = { label: string; onPress: () => void };
export type Toast = { id: number; message: string; tone?: 'default' | 'danger'; action?: ToastAction };

type ToastState = { toast: Toast | null; show: (t: Omit<Toast, 'id'>) => void; hide: () => void };

let seq = 0;
export const useToast = create<ToastState>((set) => ({
  toast: null,
  show: (t) => set({ toast: { ...t, id: ++seq } }),
  hide: () => set({ toast: null }),
}));

export const showToast = (t: Omit<Toast, 'id'>) => useToast.getState().show(t);

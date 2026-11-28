import { create } from "zustand";

export interface Toast {
  id: number;
  variant: "error" | "success";
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  dismiss: (id: number) => void;
}

export const useToasts = create<ToastState>()((set) => ({
  toasts: [],
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

let nextId = 0;
const push = (t: Omit<Toast, "id">) =>
  useToasts.setState((s) => ({ toasts: [...s.toasts, { ...t, id: nextId++ }] }));

/** Call from anywhere (stores, services, components); <Toaster /> renders them. */
export const toast = {
  error: (title: string, description?: string, action?: Toast["action"]) =>
    push({ variant: "error", title, description, action }),
  success: (title: string, description?: string) =>
    push({ variant: "success", title, description }),
};

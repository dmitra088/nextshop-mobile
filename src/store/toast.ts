import { create } from "zustand";

import type { NextRoute } from "@/lib/next";

export const TOAST_DURATION_MS = 2800;

export type ToastInput = { text: string; actionLabel?: string; href?: NextRoute };

export type ToastMessage = ToastInput & { id: number };

export type ToastState = {
  current?: ToastMessage;
  offset: number;
  show: (toast: ToastInput) => void;
  hide: () => void;
  setOffset: (offset: number) => void;
};

let lastId = 0;
let hideTimer: ReturnType<typeof setTimeout> | undefined;

function cancelHide() {
  if (hideTimer !== undefined) clearTimeout(hideTimer);
  hideTimer = undefined;
}

export const useToast = create<ToastState>()((set) => ({
  current: undefined,
  offset: 0,
  show: (toast) => {
    cancelHide();
    lastId += 1;
    const id = lastId;
    set({ current: { ...toast, id } });
    hideTimer = setTimeout(() => {
      hideTimer = undefined;
      set((state) => (state.current?.id === id ? { current: undefined } : state));
    }, TOAST_DURATION_MS);
  },
  hide: () => {
    cancelHide();
    set({ current: undefined });
  },
  setOffset: (offset) => set({ offset: Math.max(0, offset) }),
}));

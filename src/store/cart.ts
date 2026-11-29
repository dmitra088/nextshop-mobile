import { create } from "zustand";
import { persist } from "zustand/middleware";

import { addLine, cartLine, clampQty, parseCartLines, sameLine, unitCount, type AddOutcome } from "@/domain/cart";
import type { CartLine } from "@/domain/types";

import { persistedField, STORE_VERSION, storeKey, validatedStorage } from "./persist";

type PersistedCart = { lines: CartLine[] };

export type CartState = PersistedCart & {
  add: (productId: string, colour?: string, qty?: number) => AddOutcome;
  setQty: (productId: string, colour: string | undefined, qty: number) => void;
  remove: (productId: string, colour?: string) => void;
  clear: () => void;
};

const parsePersistedCart = (value: unknown): PersistedCart => ({
  lines: parseCartLines(persistedField(value, "lines")),
});

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      lines: [],
      add: (productId, colour, qty = 1) => {
        const result = addLine(get().lines, cartLine(productId, colour, qty));
        if (result.outcome === "added") set({ lines: result.lines });
        return result.outcome;
      },
      setQty: (productId, colour, qty) =>
        set((state) => ({
          lines: state.lines.map((line) =>
            sameLine(line, { productId, colour }) ? { ...line, qty: clampQty(qty) } : line
          ),
        })),
      remove: (productId, colour) =>
        set((state) => ({ lines: state.lines.filter((line) => !sameLine(line, { productId, colour })) })),
      clear: () => set({ lines: [] }),
    }),
    {
      name: storeKey("cart"),
      version: STORE_VERSION,
      storage: validatedStorage(parsePersistedCart),
      partialize: ({ lines }) => ({ lines }),
    }
  )
);

export const selectCartCount = (state: CartState) => unitCount(state.lines);

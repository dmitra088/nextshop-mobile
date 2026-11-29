import { create } from "zustand";
import { persist } from "zustand/middleware";

import { commerceApi } from "@/data/commerce/api";
import { parseSavedItems } from "@/domain/cart";
import type { SavedItem } from "@/domain/types";

import { persistedField, STORE_VERSION, storeKey, validatedStorage } from "./persist";

export type SavedToggle = "saved" | "removed";

type PersistedSaved = { items: SavedItem[] };

export type SavedState = PersistedSaved & {
  accountEmail?: string;
  toggle: (productId: string) => SavedToggle;
  save: (productId: string) => void;
  remove: (productId: string) => void;
  has: (productId: string) => boolean;
  replaceAll: (items: readonly SavedItem[]) => void;
  linkAccount: (email?: string) => void;
};

const parsePersistedSaved = (value: unknown): PersistedSaved => ({
  items: parseSavedItems(persistedField(value, "items")),
});

const isItem = (productId: string) => (item: SavedItem) => item.productId === productId;

const writeThrough = (email: string | undefined, items: readonly SavedItem[]) => {
  if (email) commerceApi.setAccountSaved(email, items).catch(() => undefined);
};

export const useSaved = create<SavedState>()(
  persist(
    (set, get) => {
      const update = (items: SavedItem[]) => {
        set({ items });
        writeThrough(get().accountEmail, items);
      };
      return {
        items: [],
        accountEmail: undefined,
        toggle: (productId) => {
          const { items } = get();
          if (items.some(isItem(productId))) {
            update(items.filter((item) => item.productId !== productId));
            return "removed";
          }
          update([{ productId, savedAt: new Date().toISOString() }, ...items]);
          return "saved";
        },
        save: (productId) => {
          const { items } = get();
          if (!items.some(isItem(productId))) update([{ productId, savedAt: new Date().toISOString() }, ...items]);
        },
        remove: (productId) => {
          const { items } = get();
          if (items.some(isItem(productId))) update(items.filter((item) => item.productId !== productId));
        },
        has: (productId) => get().items.some(isItem(productId)),
        replaceAll: (items) => set({ items: parseSavedItems(items) }),
        linkAccount: (email) => set({ accountEmail: email }),
      };
    },
    {
      name: storeKey("saved"),
      version: STORE_VERSION,
      storage: validatedStorage(parsePersistedSaved),
      partialize: ({ items }) => ({ items }),
    }
  )
);

export const selectSavedCount = (state: SavedState) => state.items.length;

export const selectIsSaved = (productId: string) => (state: SavedState) => state.items.some(isItem(productId));

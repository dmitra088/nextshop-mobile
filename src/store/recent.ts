import { create } from "zustand";
import { persist } from "zustand/middleware";

import { isProductId } from "@/domain/product";
import { MAX_SEARCH_LENGTH } from "@/lib/search";

import { persistedField, STORE_VERSION, storeKey, validatedStorage } from "./persist";

export const MAX_RECENT_SEARCHES = 8;
export const MAX_RECENT_VIEWED = 12;

type PersistedRecent = { searches: string[]; viewed: string[] };

export type RecentState = PersistedRecent & {
  addSearch: (query: string) => void;
  clearSearches: () => void;
  addViewed: (productId: string) => void;
};

const searchTerm = (query: string) => query.trim().slice(0, MAX_SEARCH_LENGTH);

const sameSearch = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

function withSearch(searches: readonly string[], query: string): string[] {
  const term = searchTerm(query);
  if (!term) return [...searches];
  return [term, ...searches.filter((search) => !sameSearch(search, term))].slice(0, MAX_RECENT_SEARCHES);
}

function withViewed(viewed: readonly string[], productId: string): string[] {
  if (!isProductId(productId)) return [...viewed];
  return [productId, ...viewed.filter((id) => id !== productId)].slice(0, MAX_RECENT_VIEWED);
}

const stringsIn = (value: unknown) =>
  Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];

const parsePersistedRecent = (value: unknown): PersistedRecent => ({
  searches: stringsIn(persistedField(value, "searches")).reduceRight(withSearch, []),
  viewed: stringsIn(persistedField(value, "viewed")).reduceRight(withViewed, []),
});

export const useRecent = create<RecentState>()(
  persist(
    (set) => ({
      searches: [],
      viewed: [],
      addSearch: (query) => {
        if (searchTerm(query)) set((state) => ({ searches: withSearch(state.searches, query) }));
      },
      clearSearches: () => set({ searches: [] }),
      addViewed: (productId) => {
        if (isProductId(productId)) set((state) => ({ viewed: withViewed(state.viewed, productId) }));
      },
    }),
    {
      name: storeKey("recent"),
      version: STORE_VERSION,
      storage: validatedStorage(parsePersistedRecent),
      partialize: ({ searches, viewed }) => ({ searches, viewed }),
    }
  )
);

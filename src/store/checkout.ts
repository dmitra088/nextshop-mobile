import { create } from "zustand";
import { persist } from "zustand/middleware";

import { parseAddress, parseCheckoutDraft, parsePayment } from "@/domain/checkout";
import type { Address, CheckoutDraft, Payment } from "@/domain/types";

import { persistedField, STORE_VERSION, storeKey, validatedStorage } from "./persist";

type PersistedCheckout = { draft: CheckoutDraft };

export type CheckoutState = PersistedCheckout & {
  addressInput?: Address;
  setAddress: (address: Address) => void;
  setAddressInput: (input: Address) => void;
  setPayment: (payment: Payment) => void;
  clear: () => void;
};

const parsePersistedCheckout = (value: unknown): PersistedCheckout => ({
  draft: parseCheckoutDraft(persistedField(value, "draft")),
});

export const useCheckout = create<CheckoutState>()(
  persist(
    (set) => ({
      draft: {},
      addressInput: undefined,
      setAddress: (address) => {
        const parsed = parseAddress(address);
        if (parsed) set((state) => ({ draft: { ...state.draft, address: parsed } }));
      },
      setPayment: (payment) => {
        const parsed = parsePayment(payment);
        if (parsed) set((state) => ({ draft: { ...state.draft, payment: parsed } }));
      },
      setAddressInput: (input) => set({ addressInput: { ...input } }),
      clear: () => set({ draft: {}, addressInput: undefined }),
    }),
    {
      name: storeKey("checkout"),
      version: STORE_VERSION,
      storage: validatedStorage(parsePersistedCheckout),
      partialize: ({ draft }) => ({ draft }),
    }
  )
);

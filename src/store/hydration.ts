import { useSyncExternalStore } from "react";

import { useCart } from "./cart";
import { useCheckout } from "./checkout";
import { useRecent } from "./recent";
import { useSaved } from "./saved";
import { useSettings } from "./settings";

const persistedStores = [useCart, useSaved, useCheckout, useSettings, useRecent] as const;

const allHydrated = () => persistedStores.every((store) => store.persist.hasHydrated());

function subscribe(onChange: () => void) {
  const unsubscribers = persistedStores.map((store) => store.persist.onFinishHydration(onChange));
  return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
}

export const useStoresHydrated = () => useSyncExternalStore(subscribe, allHydrated);

export function storesHydrated(): Promise<void> {
  return new Promise((resolve) => {
    if (allHydrated()) {
      resolve();
      return;
    }
    const unsubscribe = subscribe(() => {
      if (!allHydrated()) return;
      unsubscribe();
      resolve();
    });
  });
}

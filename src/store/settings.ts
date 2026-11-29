import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Appearance } from "@/domain/types";

import { persistedField, STORE_VERSION, storeKey, validatedStorage } from "./persist";

export const APPEARANCES = ["system", "light", "dark"] as const satisfies readonly Appearance[];

type PersistedSettings = { appearance: Appearance };

export type SettingsState = PersistedSettings & {
  setAppearance: (appearance: Appearance) => void;
};

const appearanceSchema = z.enum(APPEARANCES).catch("system");

const parsePersistedSettings = (value: unknown): PersistedSettings => ({
  appearance: appearanceSchema.parse(persistedField(value, "appearance")),
});

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      appearance: "system",
      setAppearance: (appearance) => set({ appearance: appearanceSchema.parse(appearance) }),
    }),
    {
      name: storeKey("settings"),
      version: STORE_VERSION,
      storage: validatedStorage(parsePersistedSettings),
      partialize: ({ appearance }) => ({ appearance }),
    }
  )
);

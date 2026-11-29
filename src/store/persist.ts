import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";
import type { PersistStorage } from "zustand/middleware";

export const STORE_VERSION = 1;

export const storeKey = (name: string) => `nextshop.${name}`;

const envelope = z.object({ state: z.unknown(), version: z.number().optional() });

const record = z.record(z.string(), z.unknown());

export function persistedField(value: unknown, key: string): unknown {
  const parsed = record.safeParse(value);
  return parsed.success ? parsed.data[key] : undefined;
}

export function validatedStorage<S>(parse: (value: unknown) => S): PersistStorage<S> {
  return {
    getItem: async (name) => {
      try {
        const raw = await AsyncStorage.getItem(name);
        if (raw === null) return null;
        const parsed = envelope.safeParse(JSON.parse(raw));
        return parsed.success ? { state: parse(parsed.data.state), version: parsed.data.version } : null;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => AsyncStorage.setItem(name, JSON.stringify(value)).catch(() => undefined),
    removeItem: (name) => AsyncStorage.removeItem(name).catch(() => undefined),
  };
}

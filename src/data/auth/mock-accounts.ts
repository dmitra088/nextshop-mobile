import AsyncStorage from "@react-native-async-storage/async-storage";
import { z } from "zod";

import type { AuthProvider } from "@/domain/types";
import { normalizeEmail } from "@/lib/email";

export const MOCK_ACCOUNTS_KEY = "nextshop.mock-auth.accounts";

const providerSchema = z.enum(["credential", "google", "apple"]);

const accountSchema = z.object({ email: z.string(), name: z.string(), providers: z.array(providerSchema) });

const accountsSchema = z.array(accountSchema);

export type MockAccount = z.infer<typeof accountSchema>;

async function readAccounts(): Promise<MockAccount[]> {
  try {
    const raw = await AsyncStorage.getItem(MOCK_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = accountsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

async function writeAccounts(accounts: readonly MockAccount[]) {
  await AsyncStorage.setItem(MOCK_ACCOUNTS_KEY, JSON.stringify(accounts)).catch(() => undefined);
}

export async function findAccount(email: string): Promise<MockAccount | undefined> {
  const key = normalizeEmail(email);
  return (await readAccounts()).find((account) => account.email === key);
}

export async function saveAccount(
  email: string,
  update: { name?: string; provider?: AuthProvider }
): Promise<MockAccount> {
  const key = normalizeEmail(email);
  const accounts = await readAccounts();
  const existing = accounts.find((account) => account.email === key);
  const providers = existing?.providers ?? [];
  const account: MockAccount = {
    email: key,
    name: update.name ?? existing?.name ?? "",
    providers: update.provider && !providers.includes(update.provider) ? [...providers, update.provider] : providers,
  };
  await writeAccounts([...accounts.filter((entry) => entry.email !== key), account]);
  return account;
}

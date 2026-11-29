import { z } from "zod";

import { AppError } from "@/data/errors";
import type { AuthProvider, Session, User } from "@/domain/types";
import { decodeBase64Url, encodeBase64Url } from "@/lib/base64";
import { normalizeEmail } from "@/lib/email";

import { AUTH_MESSAGES, MIN_PASSWORD_LENGTH } from "./messages";
import { findAccount, saveAccount } from "./mock-accounts";
import { providerProfile, type ProviderProfile } from "./provider-profiles";
import type { AuthSource } from "./source";

export const MOCK_TOKEN_PREFIX = "mock.";
export const MOCK_DEMO_SHOPPER = { email: "priya@example.com", name: "Priya Nair" } as const;
export const MOCK_WRONG_PASSWORD = "wrong";
export const MOCK_MIN_SIGN_IN_PASSWORD = 4;

const EMAIL = /^[^\s@]+@[^\s@]+$/;

const tokenSchema = z.object({
  v: z.literal(1),
  id: z.string(),
  email: z.string(),
  name: z.string(),
  provider: z.enum(["credential", "google", "apple"]),
  salt: z.string(),
});

const claimsSchema = z.object({ email: z.string().optional(), name: z.string().optional() });

const isEmail = (email: string) => EMAIL.test(email.trim());

function hash(text: string) {
  let value = 5381;
  for (let index = 0; index < text.length; index += 1) value = (value * 33 + text.charCodeAt(index)) >>> 0;
  return value.toString(36);
}

export const mockUserId = (email: string) => `mock-${hash(normalizeEmail(email))}`;

export function nameFromEmail(email: string) {
  const local = normalizeEmail(email).split("@")[0] ?? "";
  const words = local
    .split(/[._+-]+/)
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`);
  return words.join(" ") || email.trim();
}

const defaultName = (email: string) =>
  normalizeEmail(email) === MOCK_DEMO_SHOPPER.email ? MOCK_DEMO_SHOPPER.name : nameFromEmail(email);

const salt = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

function issueSession(user: User, provider: AuthProvider): Session {
  const payload = { v: 1, id: user.id, email: user.email, name: user.name, provider, salt: salt() };
  return { user, token: `${MOCK_TOKEN_PREFIX}${encodeBase64Url(JSON.stringify(payload))}` };
}

function readToken(token: string) {
  if (!token.startsWith(MOCK_TOKEN_PREFIX)) return undefined;
  const json = decodeBase64Url(token.slice(MOCK_TOKEN_PREFIX.length));
  if (json === undefined) return undefined;
  try {
    const parsed = tokenSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function tokenClaims(idToken: string): ProviderProfile | undefined {
  const payload = idToken.split(".")[1];
  const json = payload === undefined ? undefined : decodeBase64Url(payload);
  if (json === undefined) return undefined;
  try {
    const parsed = claimsSchema.safeParse(JSON.parse(json));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function providerIdentity(idToken: string, name?: string): { email: string; name?: string } {
  const claims = tokenClaims(idToken);
  const remembered = providerProfile(idToken);
  const email = [claims?.email, remembered?.email].find((value) => value !== undefined && isEmail(value));
  if (email === undefined) return MOCK_DEMO_SHOPPER;
  const given = [name, claims?.name, remembered?.name].find((value) => value?.trim());
  return { email, ...(given ? { name: given.trim() } : {}) };
}

async function signIn(email: string, provider: AuthProvider, name?: string): Promise<Session> {
  const existing = await findAccount(email);
  const account = await saveAccount(email, {
    name: existing?.name || name || defaultName(email),
    provider,
  });
  return issueSession({ id: mockUserId(account.email), email: account.email, name: account.name }, provider);
}

function requireAccount(token: string) {
  const payload = readToken(token);
  if (!payload) throw new AppError("unauthorized");
  return payload;
}

export const mockAuth: AuthSource = {
  async signInWithEmail(email, password) {
    if (!isEmail(email)) throw new AppError("validation", { message: AUTH_MESSAGES.invalidEmail });
    if (password === MOCK_WRONG_PASSWORD || password.length < MOCK_MIN_SIGN_IN_PASSWORD) {
      throw new AppError("invalid_credentials", { status: 401, code: "INVALID_EMAIL_OR_PASSWORD" });
    }
    return signIn(email, "credential");
  },

  async register(name, email, password) {
    if (!name.trim() || !isEmail(email) || password.length < MIN_PASSWORD_LENGTH) {
      throw new AppError("validation", { message: AUTH_MESSAGES.invalidRegistration });
    }
    const account = await saveAccount(email, { name: name.trim(), provider: "credential" });
    return issueSession({ id: mockUserId(account.email), email: account.email, name: account.name }, "credential");
  },

  async requestPasswordReset(email) {
    if (!isEmail(email)) throw new AppError("validation", { message: AUTH_MESSAGES.invalidEmail });
  },

  async signInWithGoogle(idToken) {
    const identity = providerIdentity(idToken);
    return signIn(identity.email, "google", identity.name);
  },

  async signInWithApple({ identityToken, name }) {
    const identity = providerIdentity(identityToken, name);
    return signIn(identity.email, "apple", identity.name);
  },

  async getSession(token) {
    const payload = readToken(token);
    if (!payload) return null;
    const account = await findAccount(payload.email);
    return { user: { id: payload.id, email: payload.email, name: account?.name || payload.name }, token };
  },

  signOut: async () => undefined,

  async updateProfile(token, { name }) {
    const payload = requireAccount(token);
    if (!name.trim()) throw new AppError("validation");
    const account = await saveAccount(payload.email, { name: name.trim() });
    return { id: payload.id, email: account.email, name: account.name };
  },

  async listConnectedAccounts(token) {
    const payload = requireAccount(token);
    const account = await findAccount(payload.email);
    return account && account.providers.length > 0 ? account.providers : [payload.provider];
  },
};

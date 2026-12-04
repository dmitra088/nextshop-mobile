import * as SecureStore from "expo-secure-store";
import { z } from "zod";
import { create } from "zustand";

import { api } from "@/data/api";
import { AUTH_MESSAGES } from "@/data/auth/messages";
import { getAppleCredential, getGoogleIdToken, googleSignInStatus, signOutOfGoogle } from "@/data/auth/native";
import { commerceApi } from "@/data/commerce/api";
import { AppError, isAppError, setUnauthorizedHandler, toAppError } from "@/data/errors";
import type { AuthProvider, Session, User } from "@/domain/types";
import { safeNext, type NextRoute } from "@/lib/next";

import { useCheckout } from "./checkout";
import { useSaved } from "./saved";

export const SESSION_KEY = "nextshop.session";

export type SessionStatus = "unknown" | "signedOut" | "signedIn";

export type SessionUser = User & { firstName: string };

export type SignInOptions = { next?: NextRoute; signal?: AbortSignal };

export type SessionState = {
  status: SessionStatus;
  user?: SessionUser;
  pendingNext?: NextRoute;
  signInWithEmail: (email: string, password: string, options?: SignInOptions) => Promise<void>;
  register: (name: string, email: string, password: string, options?: SignInOptions) => Promise<void>;
  signInWithGoogle: (options?: SignInOptions) => Promise<void>;
  signInWithApple: (options?: SignInOptions) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<SessionUser>;
  setPendingNext: (next?: NextRoute) => void;
  consumePendingNext: () => NextRoute | undefined;
};

const AUTH_PROVIDERS = ["credential", "google", "apple"] as const satisfies readonly AuthProvider[];

const storedSessionSchema = z.object({
  token: z.string().min(1),
  user: z.object({ id: z.string(), name: z.string(), email: z.string().min(1) }),
  provider: z.enum(AUTH_PROVIDERS).catch("credential"),
});

type StoredSession = z.infer<typeof storedSessionSchema>;

type Credentials = { generation: number; token: string; provider: AuthProvider };

let credentials: Credentials | undefined;
let generation = 0;
let restoring: Promise<void> | undefined;
const sessionEndListeners = new Set<(email: string) => void>();

export const firstNameOf = (user: Pick<User, "name" | "email">) =>
  user.name.trim().split(/\s+/)[0] || user.email.split("@")[0] || user.email;

const toSessionUser = ({ id, name, email }: User): SessionUser => ({
  id,
  name,
  email,
  firstName: firstNameOf({ name, email }),
});

const userRecord = ({ id, name, email }: User): User => ({ id, name, email });

const sameUser = (a: User, b: User) => a.id === b.id && a.name === b.name && a.email === b.email;

const nextRoute = (next: NextRoute | undefined) => (next === undefined ? undefined : safeNext(next));

const isCurrent = (snapshot: Credentials) => credentials?.generation === snapshot.generation;

async function asAppError<T>(task: () => Promise<T>): Promise<T> {
  try {
    return await task();
  } catch (error) {
    throw toAppError(error);
  }
}

function notifySessionEnd(email: string) {
  sessionEndListeners.forEach((listener) => {
    try {
      listener(email);
    } catch (error) {
      console.error(error);
    }
  });
}

function decodeStoredSession(raw: string): StoredSession | undefined {
  try {
    const parsed = storedSessionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

async function readStoredSession(): Promise<StoredSession | undefined> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY).catch(() => null);
  if (raw === null) return undefined;
  const stored = decodeStoredSession(raw);
  if (!stored) await clearStoredSession();
  return stored;
}

const writeStoredSession = (session: StoredSession) =>
  SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session)).catch(() => undefined);

const clearStoredSession = () => SecureStore.deleteItemAsync(SESSION_KEY).catch(() => undefined);

async function linkSavedToAccount(email: string) {
  const saved = useSaved.getState();
  const union = await commerceApi.mergeAccountSaved(email, saved.items).catch(() => undefined);
  if (union) saved.replaceAll(union);
  saved.linkAccount(email);
}

async function startSession(session: Session, provider: AuthProvider, options: SignInOptions = {}) {
  const user = toSessionUser(session.user);
  await writeStoredSession({ token: session.token, user: userRecord(session.user), provider });
  await linkSavedToAccount(user.email);
  generation += 1;
  credentials = { generation, token: session.token, provider };
  const next = options.signal?.aborted ? undefined : options.next;
  useSession.setState({ status: "signedIn", user, pendingNext: nextRoute(next) });
}

const signIn = (authenticate: () => Promise<Session>, provider: AuthProvider, options?: SignInOptions) =>
  asAppError(async () => startSession(await authenticate(), provider, options));

async function googleSession() {
  if ((await googleSignInStatus()) !== "ready") {
    throw new AppError("provider_unavailable", { message: AUTH_MESSAGES.googleUnavailable });
  }
  const idToken = await getGoogleIdToken();
  if (!idToken) throw new AppError("cancelled");
  return api.signInWithGoogle(idToken);
}

async function appleSession() {
  const credential = await getAppleCredential();
  if (!credential) throw new AppError("cancelled");
  return api.signInWithApple(credential);
}

async function endSession(): Promise<Credentials | undefined> {
  const ended = credentials;
  const email = useSession.getState().user?.email;
  credentials = undefined;
  generation += 1;
  useCheckout.getState().clear();
  useSaved.getState().linkAccount(undefined);
  useSession.setState({ status: "signedOut", user: undefined, pendingNext: undefined });
  if (email) notifySessionEnd(email);
  await clearStoredSession();
  return ended;
}

export const useSession = create<SessionState>()((set, get) => ({
  status: "unknown",
  user: undefined,
  pendingNext: undefined,
  signInWithEmail: (email, password, options) =>
    signIn(() => api.signInWithEmail(email.trim(), password), "credential", options),
  register: (name, email, password, options) =>
    signIn(() => api.register(name.trim(), email.trim(), password), "credential", options),
  signInWithGoogle: (options) => signIn(googleSession, "google", options),
  signInWithApple: (options) => signIn(appleSession, "apple", options),
  requestPasswordReset: (email) => asAppError(() => api.requestPasswordReset(email.trim())),
  signOut: async () => {
    if (get().status !== "signedIn") return;
    const ended = await endSession();
    if (!ended) return;
    api.signOut(ended.token).catch(() => undefined);
    if (ended.provider === "google") signOutOfGoogle().catch(() => undefined);
  },
  updateName: async (name) => {
    const snapshot = credentials;
    if (!snapshot || get().status !== "signedIn") throw new AppError("unauthorized");
    const updated = userRecord(await asAppError(() => api.updateProfile(snapshot.token, { name: name.trim() })));
    const user = toSessionUser(updated);
    const current = credentials;
    if (current && isCurrent(snapshot)) {
      set({ user });
      await writeStoredSession({ token: current.token, user: updated, provider: current.provider });
    }
    return user;
  },
  setPendingNext: (next) => set({ pendingNext: nextRoute(next) }),
  consumePendingNext: () => {
    const { pendingNext } = get();
    if (pendingNext !== undefined) set({ pendingNext: undefined });
    return pendingNext;
  },
}));

async function revalidate(snapshot: Credentials, cachedUser: User) {
  try {
    const session = await api.getSession(snapshot.token);
    if (!isCurrent(snapshot)) return;
    if (!session) {
      await endSession();
      return;
    }
    if (session.token === snapshot.token && sameUser(session.user, cachedUser)) return;
    credentials = { ...snapshot, token: session.token };
    useSession.setState({ user: toSessionUser(session.user) });
    await writeStoredSession({ token: session.token, user: userRecord(session.user), provider: snapshot.provider });
  } catch (error) {
    if (isCurrent(snapshot) && isAppError(error, "unauthorized")) await endSession();
  }
}

async function restore() {
  const stored = await readStoredSession();
  if (useSession.getState().status !== "unknown") return;
  if (!stored) {
    useSession.setState({ status: "signedOut" });
    return;
  }
  generation += 1;
  const snapshot: Credentials = { generation, token: stored.token, provider: stored.provider };
  credentials = snapshot;
  useSaved.getState().linkAccount(stored.user.email);
  useSession.setState({ status: "signedIn", user: toSessionUser(stored.user) });
  revalidate(snapshot, stored.user).catch(() => undefined);
}

export function restoreSession(): Promise<void> {
  if (useSession.getState().status !== "unknown") return Promise.resolve();
  restoring ??= restore().finally(() => {
    restoring = undefined;
  });
  return restoring;
}

export async function sessionReady(): Promise<"signedIn" | "signedOut"> {
  await restoreSession();
  return useSession.getState().status === "signedIn" ? "signedIn" : "signedOut";
}

export async function expireSession(token?: string) {
  if (useSession.getState().status !== "signedIn") return;
  if (token !== undefined && token !== credentials?.token) return;
  await endSession();
}

export function onSessionEnd(listener: (email: string) => void) {
  sessionEndListeners.add(listener);
  return () => {
    sessionEndListeners.delete(listener);
  };
}

export const sessionToken = () => credentials?.token;

export const selectIsSignedIn = (state: SessionState) => state.status === "signedIn";

setUnauthorizedHandler(expireSession);

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

import { api } from "@/data/api";
import { AUTH_MESSAGES } from "@/data/auth/messages";
import { getAppleCredential, getGoogleIdToken, googleSignInStatus, signOutOfGoogle } from "@/data/auth/native";
import { commerceApi } from "@/data/commerce/api";
import { AppError, reportUnauthorized } from "@/data/errors";
import type { Session, User } from "@/domain/types";
import { useCart } from "@/store/cart";
import { useCheckout } from "@/store/checkout";
import { useSaved } from "@/store/saved";
import {
  expireSession,
  onSessionEnd,
  restoreSession,
  SESSION_KEY,
  sessionReady,
  sessionToken,
  useSession,
} from "@/store/session";

jest.mock("@/data/api", () => ({
  api: {
    signInWithEmail: jest.fn(),
    register: jest.fn(),
    requestPasswordReset: jest.fn(),
    signInWithGoogle: jest.fn(),
    signInWithApple: jest.fn(),
    getSession: jest.fn(),
    signOut: jest.fn(),
    updateProfile: jest.fn(),
    listConnectedAccounts: jest.fn(),
  },
}));

jest.mock("@/data/auth/native", () => ({
  googleSignInStatus: jest.fn(),
  getGoogleIdToken: jest.fn(),
  getAppleCredential: jest.fn(),
  signOutOfGoogle: jest.fn(async () => undefined),
}));

const priya: User = { id: "u1", name: "Priya Nair", email: "priya@example.com" };

const session = (token = "token-1", user: User = priya): Session => ({ token, user });

const storeSession = (value: unknown) => SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(value));

async function storedSession(): Promise<unknown> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  return raw === null ? null : JSON.parse(raw);
}

const flush = () => new Promise<void>((resolve) => setImmediate(() => resolve()));

async function signInAsPriya() {
  jest.mocked(api.signInWithEmail).mockResolvedValue(session());
  await useSession.getState().signInWithEmail("priya@example.com", "hunter22");
}

beforeEach(async () => {
  await expireSession();
  useSession.setState({ status: "unknown", user: undefined, pendingNext: undefined });
  await SecureStore.deleteItemAsync(SESSION_KEY);
  await Promise.all([useCart.persist.rehydrate(), useSaved.persist.rehydrate(), useCheckout.persist.rehydrate()]);
  useCart.setState({ lines: [] });
  useSaved.setState({ items: [], accountEmail: undefined });
  useCheckout.setState({ draft: {}, addressInput: undefined });
  await AsyncStorage.clear();
  jest.mocked(api.signOut).mockResolvedValue(undefined);
  jest.mocked(api.getSession).mockResolvedValue(session());
});

describe("restoreSession", () => {
  it("opens signed in from the stored session and keeps it when NextShop can't be reached", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "credential" });
    jest.mocked(api.getSession).mockRejectedValue(new AppError("network"));

    await restoreSession();
    expect(useSession.getState()).toMatchObject({ status: "signedIn", user: { ...priya, firstName: "Priya" } });

    await flush();
    expect(api.getSession).toHaveBeenCalledWith("token-1");
    expect(useSession.getState().status).toBe("signedIn");
    expect(sessionToken()).toBe("token-1");
    await expect(sessionReady()).resolves.toBe("signedIn");
  });

  it("ends a restored session the server no longer knows", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "credential" });
    jest.mocked(api.getSession).mockResolvedValue(null);
    useCheckout.getState().setPayment({ method: "upi" });

    await restoreSession();
    await flush();
    expect(useSession.getState()).toMatchObject({ status: "signedOut", user: undefined });
    expect(await storedSession()).toBeNull();
    expect(sessionToken()).toBeUndefined();
    expect(useCheckout.getState().draft).toEqual({});
  });

  it("ends a restored session when validation is unauthorized", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "credential" });
    jest.mocked(api.getSession).mockRejectedValue(new AppError("unauthorized"));

    await restoreSession();
    await flush();
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("stores a refreshed token and user", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "google" });
    jest.mocked(api.getSession).mockResolvedValue(session("token-2", { ...priya, name: "Priya Raman" }));

    await restoreSession();
    await flush();
    expect(sessionToken()).toBe("token-2");
    expect(useSession.getState().user).toMatchObject({ name: "Priya Raman", firstName: "Priya" });
    expect(await storedSession()).toEqual({
      token: "token-2",
      user: { ...priya, name: "Priya Raman" },
      provider: "google",
    });
  });

  it("reads the stored session once however many callers wait for it", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "credential" });

    const [first, second] = await Promise.all([sessionReady(), sessionReady(), restoreSession()]);

    expect(first).toBe("signedIn");
    expect(second).toBe("signedIn");
    expect(SecureStore.getItemAsync).toHaveBeenCalledTimes(1);
  });

  it("starts signed out without a stored session or with an unreadable one", async () => {
    await expect(sessionReady()).resolves.toBe("signedOut");
    expect(useSession.getState().status).toBe("signedOut");

    useSession.setState({ status: "unknown" });
    await SecureStore.setItemAsync(SESSION_KEY, "{not json");
    await restoreSession();
    expect(useSession.getState().status).toBe("signedOut");
    expect(await storedSession()).toBeNull();
    expect(api.getSession).not.toHaveBeenCalled();
  });

  it("ignores a validation that finishes after the user signed out", async () => {
    await storeSession({ token: "token-1", user: priya, provider: "credential" });
    let finish: (value: Session | null) => void = () => undefined;
    jest.mocked(api.getSession).mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );

    await restoreSession();
    await useSession.getState().signOut();
    finish(session("token-2"));
    await flush();
    expect(useSession.getState().status).toBe("signedOut");
    expect(await storedSession()).toBeNull();
    expect(sessionToken()).toBeUndefined();
  });
});

describe("signing in", () => {
  beforeEach(() => {
    useSession.setState({ status: "signedOut" });
  });

  it("persists the session, merges the device saved list and keeps next", async () => {
    useSaved.setState({ items: [{ productId: "3", savedAt: "2026-09-10T00:00:00.000Z" }] });
    await commerceApi.setAccountSaved("priya@example.com", [{ productId: "2", savedAt: "2026-09-12T00:00:00.000Z" }]);
    jest.mocked(api.signInWithEmail).mockResolvedValue(session());

    await useSession.getState().signInWithEmail(" priya@example.com ", "hunter22", { next: "/checkout/shipping" });

    expect(api.signInWithEmail).toHaveBeenCalledWith("priya@example.com", "hunter22");
    expect(useSession.getState()).toMatchObject({
      status: "signedIn",
      user: { email: "priya@example.com", firstName: "Priya" },
      pendingNext: "/checkout/shipping",
    });
    expect(await storedSession()).toEqual({ token: "token-1", user: priya, provider: "credential" });
    expect(sessionToken()).toBe("token-1");
    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["2", "3"]);
    expect(await commerceApi.getAccountSaved("priya@example.com")).toEqual(useSaved.getState().items);
    expect(useSaved.getState().accountEmail).toBe("priya@example.com");
  });

  it("keeps the token out of AsyncStorage and out of the store state", async () => {
    jest.mocked(api.signInWithEmail).mockResolvedValue(session("secret-token"));
    await useSession.getState().signInWithEmail("priya@example.com", "hunter22");
    useCart.getState().add("1");

    const stored = await AsyncStorage.multiGet(await AsyncStorage.getAllKeys());
    expect(stored.length).toBeGreaterThan(0);
    expect(stored.some(([, value]) => value?.includes("secret-token"))).toBe(false);
    expect(JSON.stringify(useSession.getState())).not.toContain("secret-token");
    expect(sessionToken()).toBe("secret-token");
  });

  it("stays signed out when the email and password don't match", async () => {
    jest.mocked(api.signInWithEmail).mockRejectedValue(new AppError("invalid_credentials", { status: 401 }));

    await expect(
      useSession.getState().signInWithEmail("priya@example.com", "wrong", { next: "/saved" })
    ).rejects.toMatchObject({ kind: "invalid_credentials", message: "That email and password don't match." });
    expect(useSession.getState()).toMatchObject({ status: "signedOut", user: undefined, pendingNext: undefined });
    expect(await storedSession()).toBeNull();
    expect(sessionToken()).toBeUndefined();
  });

  it("registers and signs in with the new account", async () => {
    const sam = { id: "u2", name: "Sam Lee", email: "sam.lee@example.com" };
    jest.mocked(api.register).mockResolvedValue(session("token-9", sam));

    await useSession.getState().register(" Sam Lee ", "sam.lee@example.com", "longenough", { next: "/account" });

    expect(api.register).toHaveBeenCalledWith("Sam Lee", "sam.lee@example.com", "longenough");
    expect(useSession.getState()).toMatchObject({
      status: "signedIn",
      user: { firstName: "Sam" },
      pendingNext: "/account",
    });
  });

  it("still signs in, but drops next, when the sheet that asked was closed before the answer came", async () => {
    const leaving = new AbortController();
    jest.mocked(api.signInWithEmail).mockImplementation(async () => {
      leaving.abort();
      return session();
    });

    await useSession.getState().signInWithEmail("priya@example.com", "hunter22", {
      next: "/checkout/shipping",
      signal: leaving.signal,
    });

    expect(useSession.getState()).toMatchObject({ status: "signedIn", pendingNext: undefined });
  });

  it("never keeps an unsafe next", async () => {
    jest.mocked(api.signInWithEmail).mockResolvedValue(session());
    await useSession.getState().signInWithEmail("priya@example.com", "hunter22", { next: "//evil.example" });
    expect(useSession.getState().pendingNext).toBe("/account");
  });

  it("signs in with Google through the native SDK", async () => {
    jest.mocked(googleSignInStatus).mockResolvedValue("ready");
    jest.mocked(getGoogleIdToken).mockResolvedValue("google-id-token");
    jest.mocked(api.signInWithGoogle).mockResolvedValue(session("token-g"));

    await useSession.getState().signInWithGoogle({ next: "/saved" });

    expect(api.signInWithGoogle).toHaveBeenCalledWith("google-id-token");
    expect(useSession.getState()).toMatchObject({ status: "signedIn", pendingNext: "/saved" });
    expect(await storedSession()).toMatchObject({ token: "token-g", provider: "google" });
  });

  it("signs in with Apple through the native SDK", async () => {
    const credential = { identityToken: "apple-token", nonce: "nonce-1", name: "Priya Nair" };
    jest.mocked(getAppleCredential).mockResolvedValue(credential);
    jest.mocked(api.signInWithApple).mockResolvedValue(session("token-a"));

    await useSession.getState().signInWithApple();

    expect(api.signInWithApple).toHaveBeenCalledWith(credential);
    expect(await storedSession()).toMatchObject({ token: "token-a", provider: "apple" });
  });

  it("reports a cancelled or unavailable provider without signing in", async () => {
    jest.mocked(googleSignInStatus).mockResolvedValue("ready");
    jest.mocked(getGoogleIdToken).mockResolvedValue(null);
    await expect(useSession.getState().signInWithGoogle()).rejects.toMatchObject({ kind: "cancelled" });

    jest.mocked(googleSignInStatus).mockResolvedValue("not_configured");
    await expect(useSession.getState().signInWithGoogle()).rejects.toMatchObject({
      kind: "provider_unavailable",
      message: AUTH_MESSAGES.googleUnavailable,
    });
    expect(getGoogleIdToken).toHaveBeenCalledTimes(1);

    jest
      .mocked(getAppleCredential)
      .mockRejectedValueOnce(new AppError("provider_unavailable", { message: AUTH_MESSAGES.appleUnavailable }));
    await expect(useSession.getState().signInWithApple()).rejects.toMatchObject({
      kind: "provider_unavailable",
      message: AUTH_MESSAGES.appleUnavailable,
    });

    jest.mocked(getAppleCredential).mockResolvedValue(null);
    await expect(useSession.getState().signInWithApple()).rejects.toMatchObject({ kind: "cancelled" });

    expect(useSession.getState().status).toBe("signedOut");
    expect(api.signInWithGoogle).not.toHaveBeenCalled();
    expect(api.signInWithApple).not.toHaveBeenCalled();
  });
});

describe("pending next", () => {
  it("is consumed once and sanitised when set directly", () => {
    const { setPendingNext, consumePendingNext } = useSession.getState();
    setPendingNext("/account/orders/0994");
    expect(consumePendingNext()).toBe("/account/orders/0994");
    expect(consumePendingNext()).toBeUndefined();
    setPendingNext("//evil.example");
    expect(useSession.getState().pendingNext).toBe("/account");
  });
});

describe("signing out", () => {
  it("clears the session and checkout progress but keeps the cart and device saved list", async () => {
    await signInAsPriya();
    useCart.getState().add("1", "Matte black");
    useSaved.getState().toggle("6");
    useCheckout.getState().setPayment({ method: "upi" });
    useCheckout
      .getState()
      .setAddressInput({ name: "Priya Nair", line1: "12 MG Road", city: "", postcode: "", phone: "" });
    const ended = jest.fn();
    const stopListening = onSessionEnd(ended);

    await useSession.getState().signOut();
    stopListening();

    expect(useSession.getState()).toMatchObject({ status: "signedOut", user: undefined, pendingNext: undefined });
    expect(api.signOut).toHaveBeenCalledWith("token-1");
    expect(await storedSession()).toBeNull();
    expect(sessionToken()).toBeUndefined();
    expect(useCheckout.getState()).toMatchObject({ draft: {}, addressInput: undefined });
    expect(useCart.getState().lines).toEqual([{ productId: "1", colour: "Matte black", qty: 1 }]);
    expect(useSaved.getState().items.map((item) => item.productId)).toEqual(["6"]);
    expect(useSaved.getState().accountEmail).toBeUndefined();
    expect(ended).toHaveBeenCalledWith("priya@example.com");
  });

  it("signs out locally even when the request fails, and signs out of Google after a Google session", async () => {
    jest.mocked(googleSignInStatus).mockResolvedValue("ready");
    jest.mocked(getGoogleIdToken).mockResolvedValue("google-id-token");
    jest.mocked(api.signInWithGoogle).mockResolvedValue(session("token-g"));
    jest.mocked(api.signOut).mockRejectedValue(new AppError("network"));
    await useSession.getState().signInWithGoogle();

    await expect(useSession.getState().signOut()).resolves.toBeUndefined();
    await flush();
    expect(useSession.getState().status).toBe("signedOut");
    expect(signOutOfGoogle).toHaveBeenCalledTimes(1);
  });

  it("doesn't sign out of Google after an email session", async () => {
    await signInAsPriya();
    await useSession.getState().signOut();
    expect(signOutOfGoogle).not.toHaveBeenCalled();
  });

  it("ends the session when an authenticated request is rejected", async () => {
    await signInAsPriya();
    useCheckout.getState().setPayment({ method: "netbanking" });

    reportUnauthorized("token-1");
    await flush();

    expect(useSession.getState().status).toBe("signedOut");
    expect(useCheckout.getState().draft).toEqual({});
    expect(await storedSession()).toBeNull();
    expect(api.signOut).not.toHaveBeenCalled();
  });

  it("ignores a rejection of an older session's token", async () => {
    await signInAsPriya();
    await useSession.getState().signOut();
    jest.mocked(api.signInWithEmail).mockResolvedValue(session("token-2"));
    await useSession.getState().signInWithEmail("priya@example.com", "hunter22");

    reportUnauthorized("token-1");
    await flush();

    expect(useSession.getState().status).toBe("signedIn");
    expect(sessionToken()).toBe("token-2");
  });
});

describe("updateName", () => {
  it("updates the account and the cached user", async () => {
    await signInAsPriya();
    jest.mocked(api.updateProfile).mockResolvedValue({ ...priya, name: "Priya Raman" });

    await expect(useSession.getState().updateName(" Priya Raman ")).resolves.toMatchObject({ name: "Priya Raman" });

    expect(api.updateProfile).toHaveBeenCalledWith("token-1", { name: "Priya Raman" });
    expect(useSession.getState().user).toMatchObject({ name: "Priya Raman", firstName: "Priya" });
    expect(await storedSession()).toMatchObject({ user: { name: "Priya Raman" } });
  });

  it("refuses while signed out", async () => {
    useSession.setState({ status: "signedOut" });
    await expect(useSession.getState().updateName("Priya")).rejects.toMatchObject({ kind: "unauthorized" });
  });
});

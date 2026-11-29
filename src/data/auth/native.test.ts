import { GoogleSignin } from "@react-native-google-signin/google-signin";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { Platform } from "react-native";

import {
  appleSignInAvailable,
  getAppleCredential,
  getGoogleIdToken,
  googleSignInStatus,
  signOutOfGoogle,
} from "@/data/auth/native";
import { providerProfile } from "@/data/auth/provider-profiles";
import type { AppConfig } from "@/data/config";
import { isAppError } from "@/data/errors";

const mockConfig: AppConfig = { dataSource: "mock", webUrl: "https://nextshop.example", appleSignIn: true };

jest.mock("@/data/config", () => ({
  get config() {
    return mockConfig;
  },
}));

jest.mock("expo-apple-authentication", () => ({
  isAvailableAsync: jest.fn(async () => true),
  signInAsync: jest.fn(),
  AppleAuthenticationScope: { FULL_NAME: 0, EMAIL: 1 },
}));

jest.mock("expo-crypto", () => ({
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  getRandomBytes: jest.fn((count: number) => new Uint8Array(count).fill(171)),
  digestStringAsync: jest.fn(async () => "C0FFEE"),
}));

const isIos = Platform.OS === "ios";

const RAW_NONCE = "ab".repeat(32);

function configureGoogleIds() {
  mockConfig.googleWebClientId = "web-client.apps.googleusercontent.com";
  mockConfig.googleIosClientId = "ios-client.apps.googleusercontent.com";
}

async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isAppError(error)) return error;
    throw error;
  }
  throw new Error("Expected the call to fail");
}

beforeEach(() => {
  mockConfig.googleWebClientId = undefined;
  mockConfig.googleIosClientId = undefined;
  mockConfig.appleSignIn = true;
});

describe("Google", () => {
  it("is not configured without client ids, and refuses to start", async () => {
    expect(await googleSignInStatus()).toBe("not_configured");
    expect(await failure(getGoogleIdToken())).toMatchObject({
      kind: "provider_unavailable",
      message: "Google sign-in isn't set up yet — use email.",
    });
    expect(GoogleSignin.signIn).not.toHaveBeenCalled();
  });

  it("needs the iOS client id on iOS only", async () => {
    mockConfig.googleWebClientId = "web-client.apps.googleusercontent.com";
    expect(await googleSignInStatus()).toBe(isIos ? "not_configured" : "ready");
  });

  it("is ready once configured, configuring the SDK once", async () => {
    configureGoogleIds();
    expect(await googleSignInStatus()).toBe("ready");
    expect(await googleSignInStatus()).toBe("ready");
    expect(GoogleSignin.configure).toHaveBeenCalledTimes(1);
    expect(GoogleSignin.configure).toHaveBeenCalledWith({
      webClientId: "web-client.apps.googleusercontent.com",
      iosClientId: "ios-client.apps.googleusercontent.com",
    });
  });

  it("reports missing Play Services on Android", async () => {
    configureGoogleIds();
    if (!isIos) {
      jest.mocked(GoogleSignin.hasPlayServices).mockRejectedValueOnce(new Error("PLAY_SERVICES_NOT_AVAILABLE"));
    }
    expect(await googleSignInStatus()).toBe(isIos ? "ready" : "no_play_services");
    expect(GoogleSignin.hasPlayServices).toHaveBeenCalledTimes(isIos ? 0 : 1);
  });

  it("returns the id token and hands the profile to the mock backend", async () => {
    configureGoogleIds();
    expect(await getGoogleIdToken()).toBe("mock-google-id-token");
    expect(providerProfile("mock-google-id-token")).toEqual({ email: "priya@example.com", name: "Priya Nair" });
  });

  it("returns null when the shopper cancels", async () => {
    configureGoogleIds();
    jest.mocked(GoogleSignin.signIn).mockResolvedValueOnce({ type: "cancelled", data: null });
    expect(await getGoogleIdToken()).toBeNull();
    jest
      .mocked(GoogleSignin.signIn)
      .mockRejectedValueOnce(Object.assign(new Error("cancelled"), { code: "SIGN_IN_CANCELLED" }));
    expect(await getGoogleIdToken()).toBeNull();
  });

  it("fails as not set up when Google returns no id token", async () => {
    configureGoogleIds();
    jest.mocked(GoogleSignin.signIn).mockResolvedValueOnce({
      type: "success",
      data: {
        idToken: null,
        serverAuthCode: null,
        scopes: [],
        user: { id: "1", email: "a@b.c", name: null, givenName: null, familyName: null, photo: null },
      },
    });
    expect((await failure(getGoogleIdToken())).kind).toBe("provider_unavailable");
  });

  it("wraps unexpected SDK failures", async () => {
    configureGoogleIds();
    jest.mocked(GoogleSignin.signIn).mockRejectedValueOnce(new Error("boom"));
    expect((await failure(getGoogleIdToken())).kind).toBe("unknown");
  });

  it("signs out of Google only when configured and never throws", async () => {
    await signOutOfGoogle();
    expect(GoogleSignin.signOut).not.toHaveBeenCalled();
    configureGoogleIds();
    jest.mocked(GoogleSignin.signOut).mockRejectedValueOnce(new Error("offline"));
    await expect(signOutOfGoogle()).resolves.toBeUndefined();
    expect(GoogleSignin.signOut).toHaveBeenCalledTimes(1);
  });
});

describe("Apple", () => {
  it("is available on iOS only, when enabled", async () => {
    expect(await appleSignInAvailable()).toBe(isIos);
    mockConfig.appleSignIn = false;
    expect(await appleSignInAvailable()).toBe(false);
  });

  it("follows the device's availability check", async () => {
    jest.mocked(AppleAuthentication.isAvailableAsync).mockResolvedValueOnce(false);
    expect(await appleSignInAvailable()).toBe(false);
  });

  it("requests name and email with a hashed nonce and returns the raw nonce", async () => {
    if (!isIos) {
      expect(await failure(getAppleCredential())).toMatchObject({
        kind: "provider_unavailable",
        message: "Apple sign-in isn't set up yet — use email.",
      });
      return;
    }
    jest.mocked(AppleAuthentication.signInAsync).mockResolvedValueOnce({
      user: "apple-user",
      state: null,
      fullName: {
        givenName: "Priya",
        familyName: "Nair",
        middleName: null,
        namePrefix: null,
        nameSuffix: null,
        nickname: null,
      },
      email: "priya@example.com",
      realUserStatus: 2,
      identityToken: "apple-identity-token",
      authorizationCode: "code",
    });
    expect(await getAppleCredential()).toEqual({
      identityToken: "apple-identity-token",
      nonce: RAW_NONCE,
      name: "Priya Nair",
    });
    expect(Crypto.digestStringAsync).toHaveBeenCalledWith("SHA-256", RAW_NONCE);
    expect(AppleAuthentication.signInAsync).toHaveBeenCalledWith({ requestedScopes: [0, 1], nonce: "c0ffee" });
    expect(providerProfile("apple-identity-token")).toEqual({ email: "priya@example.com", name: "Priya Nair" });
  });

  it("leaves the name out when Apple doesn't send it, and returns null on cancel", async () => {
    if (!isIos) return;
    jest.mocked(AppleAuthentication.signInAsync).mockResolvedValueOnce({
      user: "apple-user",
      state: null,
      fullName: null,
      email: null,
      realUserStatus: 1,
      identityToken: "second-token",
      authorizationCode: null,
    });
    expect(await getAppleCredential()).toEqual({ identityToken: "second-token", nonce: RAW_NONCE });
    jest
      .mocked(AppleAuthentication.signInAsync)
      .mockRejectedValueOnce(Object.assign(new Error("The user canceled"), { code: "ERR_REQUEST_CANCELED" }));
    expect(await getAppleCredential()).toBeNull();
  });
});

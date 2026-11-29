import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from "@react-native-google-signin/google-signin";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { Platform } from "react-native";

import { config } from "@/data/config";
import { AppError, isAppError } from "@/data/errors";

import { AUTH_MESSAGES } from "./messages";
import { rememberProviderProfile, type ProviderProfile } from "./provider-profiles";
import type { AppleCredential } from "./source";

export type GoogleSignInStatus = "ready" | "not_configured" | "no_play_services";

const APPLE_CANCELLED = "ERR_REQUEST_CANCELED";
const NONCE_BYTES = 32;

let configuredClients: string | undefined;

function configureGoogle() {
  const { googleWebClientId: webClientId, googleIosClientId: iosClientId } = config;
  if (!webClientId || (Platform.OS === "ios" && !iosClientId)) return false;
  const clients = `${webClientId} ${iosClientId ?? ""}`;
  if (configuredClients !== clients) {
    GoogleSignin.configure({ webClientId, iosClientId });
    configuredClients = clients;
  }
  return true;
}

const googleUnavailable = (cause?: unknown) =>
  new AppError("provider_unavailable", { message: AUTH_MESSAGES.googleUnavailable, cause });

const appleUnavailable = (cause?: unknown) =>
  new AppError("provider_unavailable", { message: AUTH_MESSAGES.appleUnavailable, cause });

function remember(token: string, profile: ProviderProfile) {
  if (config.dataSource === "mock") rememberProviderProfile(token, profile);
}

async function hasPlayServices(showUpdateDialog: boolean) {
  if (Platform.OS !== "android") return true;
  try {
    return (await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: showUpdateDialog })) !== false;
  } catch {
    return false;
  }
}

export async function googleSignInStatus(): Promise<GoogleSignInStatus> {
  if (!configureGoogle()) return "not_configured";
  return (await hasPlayServices(false)) ? "ready" : "no_play_services";
}

export async function getGoogleIdToken(): Promise<string | null> {
  if (!configureGoogle()) throw googleUnavailable();
  if (!(await hasPlayServices(true))) throw googleUnavailable();
  try {
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return null;
    const { idToken, user } = response.data;
    if (!idToken) throw googleUnavailable();
    remember(idToken, { email: user.email, name: user.name ?? undefined });
    return idToken;
  } catch (error) {
    if (isAppError(error)) throw error;
    if (isErrorWithCode(error)) {
      if (error.code === statusCodes.SIGN_IN_CANCELLED || error.code === statusCodes.IN_PROGRESS) return null;
      if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw googleUnavailable(error);
    }
    throw new AppError("unknown", { cause: error });
  }
}

export async function signOutOfGoogle() {
  if (!configureGoogle()) return;
  await GoogleSignin.signOut().catch(() => null);
}

export async function appleSignInAvailable() {
  if (Platform.OS !== "ios" || !config.appleSignIn) return false;
  try {
    return (await AppleAuthentication.isAvailableAsync()) === true;
  } catch {
    return false;
  }
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const fullName = (name: AppleAuthentication.AppleAuthenticationFullName | null) =>
  [name?.givenName, name?.familyName]
    .map((part) => part?.trim())
    .filter((part): part is string => !!part)
    .join(" ");

const isAppleCancel = (error: unknown) => error instanceof Error && "code" in error && error.code === APPLE_CANCELLED;

export async function getAppleCredential(): Promise<AppleCredential | null> {
  if (!(await appleSignInAvailable())) throw appleUnavailable();
  const nonce = hex(Crypto.getRandomBytes(NONCE_BYTES));
  try {
    const hashedNonce = (await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce)).toLowerCase();
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashedNonce,
    });
    if (!credential.identityToken) throw appleUnavailable();
    const name = fullName(credential.fullName);
    remember(credential.identityToken, { email: credential.email ?? undefined, name: name || undefined });
    return { identityToken: credential.identityToken, nonce, ...(name ? { name } : {}) };
  } catch (error) {
    if (isAppError(error)) throw error;
    if (isAppleCancel(error)) return null;
    throw new AppError("unknown", { cause: error });
  }
}

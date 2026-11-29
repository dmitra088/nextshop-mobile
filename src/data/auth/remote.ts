import { z } from "zod";

import { AppError, isAppError, toAppError, type AppErrorKind } from "@/data/errors";
import { request } from "@/data/http";
import type { AuthProvider, Session, User } from "@/domain/types";
import { joinUrl, originOf } from "@/lib/url";

import { readSessionCookie } from "./cookies";
import { AUTH_MESSAGES } from "./messages";
import type { AuthSource } from "./source";

export type RemoteAuthConfig = { apiUrl: string; webUrl: string };

const userSchema = z.object({ id: z.string(), name: z.string(), email: z.string() });

const sessionStartSchema = z.object({ user: userSchema });

const currentSessionSchema = z.object({ session: z.object({}), user: userSchema }).nullable();

const accountsSchema = z.array(z.object({ providerId: z.string() }));

const anyBody = z.unknown();

const CODE_KINDS: ReadonlyMap<string, AppErrorKind> = new Map([
  ["INVALID_EMAIL_OR_PASSWORD", "invalid_credentials"],
  ["USER_ALREADY_EXISTS", "exists"],
  ["USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", "exists"],
  ["PASSWORD_TOO_SHORT", "validation"],
  ["PASSWORD_TOO_LONG", "validation"],
  ["INVALID_EMAIL", "validation"],
  ["VALIDATION_ERROR", "validation"],
  ["not_invited", "not_invited"],
  ["NOT_INVITED", "not_invited"],
  ["account_not_linked", "account_not_linked"],
  ["ACCOUNT_NOT_LINKED", "account_not_linked"],
  ["PROVIDER_NOT_FOUND", "provider_unavailable"],
  ["ID_TOKEN_NOT_SUPPORTED", "provider_unavailable"],
  ["INVALID_TOKEN", "unknown"],
  ["FAILED_TO_GET_USER_INFO", "unknown"],
  ["USER_EMAIL_NOT_FOUND", "unknown"],
  ["EMAIL_NOT_VERIFIED", "unknown"],
  ["FAILED_TO_CREATE_USER", "unavailable"],
  ["FAILED_TO_CREATE_SESSION", "unavailable"],
  ["BANNED_USER", "unauthorized"],
]);

const ACCOUNT_NOT_LINKED_DETAIL = "account not linked";

const PROVIDERS: ReadonlyMap<string, AuthProvider> = new Map([
  ["credential", "credential"],
  ["google", "google"],
  ["apple", "apple"],
]);

type FailureMessages = Partial<Record<AppErrorKind, string>>;

function refinedKind(error: AppError, authenticated: boolean): AppErrorKind {
  if (error.code === "OAUTH_LINK_ERROR") {
    return error.detail === ACCOUNT_NOT_LINKED_DETAIL ? "account_not_linked" : "unknown";
  }
  const mapped = error.code === undefined ? undefined : CODE_KINDS.get(error.code);
  if (mapped) return mapped;
  if (error.kind === "unauthorized" && !authenticated) return "unknown";
  return error.kind;
}

export function authFailure(error: unknown, messages: FailureMessages = {}, authenticated = false): AppError {
  const failure = toAppError(error);
  const kind = refinedKind(failure, authenticated);
  const message = failure.code === "BANNED_USER" ? AUTH_MESSAGES.suspended : messages[kind];
  if (kind === failure.kind && message === undefined) return failure;
  return new AppError(kind, {
    message,
    status: failure.status,
    code: failure.code,
    detail: failure.detail,
    cause: failure,
  });
}

const toUser = (user: z.infer<typeof userSchema>): User => ({ id: user.id, name: user.name, email: user.email });

const splitName = (name: string) => {
  const [firstName = "", ...rest] = name.trim().split(/\s+/);
  const lastName = rest.join(" ");
  return { firstName, ...(lastName ? { lastName } : {}) };
};

export function createRemoteAuth({ apiUrl, webUrl }: RemoteAuthConfig): AuthSource {
  const origin = originOf(webUrl);
  const endpoint = (path: string) => joinUrl(apiUrl, `/api/auth${path}`);

  async function startSession(path: string, body: object, messages: FailureMessages): Promise<Session> {
    try {
      const { data, headers } = await request({
        url: endpoint(path),
        method: "POST",
        body,
        schema: sessionStartSchema,
      });
      const cookie = readSessionCookie(headers);
      if (cookie.kind !== "set") {
        throw new AppError("unavailable", { detail: "The sign-in response had no session cookie." });
      }
      return { user: toUser(data.user), token: cookie.pair };
    } catch (error) {
      throw authFailure(error, messages);
    }
  }

  async function getSession(token: string): Promise<Session | null> {
    try {
      const { data, headers } = await request({ url: endpoint("/get-session"), token, schema: currentSessionSchema });
      if (!data) return null;
      const cookie = readSessionCookie(headers);
      if (cookie.kind === "cleared") return null;
      return { user: toUser(data.user), token: cookie.kind === "set" ? cookie.pair : token };
    } catch (error) {
      if (isAppError(error, "unauthorized")) return null;
      throw authFailure(error, {}, true);
    }
  }

  return {
    signInWithEmail: (email, password) =>
      startSession("/sign-in/email", { email: email.trim(), password }, { validation: AUTH_MESSAGES.invalidEmail }),

    register: (name, email, password) =>
      startSession(
        "/sign-up/email",
        { name: name.trim(), email: email.trim(), password },
        { validation: AUTH_MESSAGES.invalidRegistration }
      ),

    async requestPasswordReset(email) {
      try {
        await request({
          url: endpoint("/request-password-reset"),
          method: "POST",
          body: { email: email.trim(), redirectTo: "/reset-password" },
          schema: anyBody,
        });
      } catch (error) {
        throw authFailure(error, { validation: AUTH_MESSAGES.invalidEmail });
      }
    },

    signInWithGoogle: (idToken) =>
      startSession(
        "/sign-in/social",
        { provider: "google", idToken: { token: idToken } },
        { provider_unavailable: AUTH_MESSAGES.googleUnavailable }
      ),

    signInWithApple: ({ identityToken, nonce, name }) =>
      startSession(
        "/sign-in/social",
        {
          provider: "apple",
          idToken: { token: identityToken, nonce, ...(name?.trim() ? { user: { name: splitName(name) } } : {}) },
        },
        { provider_unavailable: AUTH_MESSAGES.appleUnavailable }
      ),

    getSession,

    async signOut(token) {
      try {
        await request({ url: endpoint("/sign-out"), method: "POST", body: {}, token, origin, schema: anyBody });
      } catch (error) {
        throw authFailure(error, {}, true);
      }
    },

    async updateProfile(token, { name }) {
      try {
        await request({
          url: endpoint("/update-user"),
          method: "POST",
          body: { name: name.trim() },
          token,
          origin,
          schema: anyBody,
        });
      } catch (error) {
        throw authFailure(error, {}, true);
      }
      const session = await getSession(token);
      if (!session) throw new AppError("unauthorized");
      return session.user;
    },

    async listConnectedAccounts(token) {
      try {
        const { data } = await request({ url: endpoint("/list-accounts"), token, schema: accountsSchema });
        return [...new Set(data.flatMap(({ providerId }) => PROVIDERS.get(providerId) ?? []))];
      } catch (error) {
        throw authFailure(error, {}, true);
      }
    },
  };
}

import { parseHttpUrl } from "@/lib/url";

export type DataSource = "remote" | "mock";

type ConfigBase = {
  webUrl: string;
  googleWebClientId?: string;
  googleIosClientId?: string;
  appleSignIn: boolean;
};

export type RemoteConfig = ConfigBase & { dataSource: "remote"; apiUrl: string };

export type MockConfig = ConfigBase & { dataSource: "mock"; apiUrl?: undefined };

export type AppConfig = RemoteConfig | MockConfig;

export type PublicEnv = {
  EXPO_PUBLIC_API_URL?: string;
  EXPO_PUBLIC_WEB_URL?: string;
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?: string;
  EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?: string;
  EXPO_PUBLIC_APPLE_SIGN_IN?: string;
};

export const FALLBACK_WEB_URL = "https://nextshop.example";

export const WEB_PAGES = {
  terms: "/terms",
  privacy: "/privacy",
  help: "/help",
  resetPassword: "/reset-password",
} as const;

const trimmed = (value: string | undefined) => value?.trim() || undefined;

function checkedUrl(name: keyof PublicEnv, raw: string | undefined) {
  const url = parseHttpUrl(raw);
  if (url === undefined && trimmed(raw) !== undefined && __DEV__) {
    console.warn(`${name} must be an http(s) URL; ignoring it.`);
  }
  return url;
}

export function readConfig(env: PublicEnv): AppConfig {
  const apiUrl = checkedUrl("EXPO_PUBLIC_API_URL", env.EXPO_PUBLIC_API_URL);
  const base = {
    webUrl: checkedUrl("EXPO_PUBLIC_WEB_URL", env.EXPO_PUBLIC_WEB_URL) ?? apiUrl ?? FALLBACK_WEB_URL,
    googleWebClientId: trimmed(env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID),
    googleIosClientId: trimmed(env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID),
  };
  if (apiUrl === undefined) return { ...base, dataSource: "mock", appleSignIn: true };
  return { ...base, dataSource: "remote", apiUrl, appleSignIn: trimmed(env.EXPO_PUBLIC_APPLE_SIGN_IN) === "true" };
}

export const config: AppConfig = readConfig({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  EXPO_PUBLIC_APPLE_SIGN_IN: process.env.EXPO_PUBLIC_APPLE_SIGN_IN,
});

export const webPage = (path: string, from: Pick<AppConfig, "webUrl"> = config) =>
  `${from.webUrl}${path.startsWith("/") ? path : `/${path}`}`;

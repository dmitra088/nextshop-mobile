import * as Application from "expo-application";
import Constants from "expo-constants";

type AppVersion = { version?: string | null; build?: string | null };

export function appVersionLabel({ version, build }: AppVersion) {
  return ["NextShop", version, build ? `(${build})` : undefined].filter(Boolean).join(" ");
}

export const installedAppVersion = (): AppVersion => ({
  version: Application.nativeApplicationVersion ?? Constants.expoConfig?.version,
  build: Application.nativeBuildVersion,
});

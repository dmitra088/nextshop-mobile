import type { ConfigContext, ExpoConfig } from "expo/config";
import { withGradleProperties, type ConfigPlugin } from "expo/config-plugins";

const GOOGLE_CLIENT_SUFFIX = ".apps.googleusercontent.com";

const CMAKE_OBJECT_PATH_MAX = { key: "expo.android.cmakeObjectPathMax", value: "250" };

const withWindowsCmakePaths: ConfigPlugin = (config) =>
  withGradleProperties(config, (gradle) => {
    if (process.platform !== "win32") return gradle;
    gradle.modResults = [
      ...gradle.modResults.filter((item) => item.type !== "property" || item.key !== CMAKE_OBJECT_PATH_MAX.key),
      { type: "property", ...CMAKE_OBJECT_PATH_MAX },
    ];
    return gradle;
  });

function googleIosUrlScheme(clientId: string | undefined) {
  if (!clientId?.endsWith(GOOGLE_CLIENT_SUFFIX)) return undefined;
  return `com.googleusercontent.apps.${clientId.slice(0, -GOOGLE_CLIENT_SUFFIX.length)}`;
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const iosUrlScheme = googleIosUrlScheme(process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID);

  return withWindowsCmakePaths({
    ...config,
    name: "NextShop",
    slug: "nextshop",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/icon.png",
    scheme: "nextshop",
    userInterfaceStyle: "automatic",
    platforms: ["ios", "android"],
    backgroundColor: "#ffffff",
    ios: {
      bundleIdentifier: "com.dmitra088.nextshop",
      supportsTablet: false,
      usesAppleSignIn: true,
    },
    android: {
      package: "com.dmitra088.nextshop",
      adaptiveIcon: {
        backgroundColor: "#171717",
        foregroundImage: "./assets/images/android-icon-foreground.png",
        backgroundImage: "./assets/images/android-icon-background.png",
        monochromeImage: "./assets/images/android-icon-monochrome.png",
      },
      predictiveBackGestureEnabled: false,
    },
    plugins: [
      "expo-router",
      [
        "expo-splash-screen",
        {
          backgroundColor: "#ffffff",
          image: "./assets/images/splash-icon.png",
          imageWidth: 96,
          dark: { backgroundColor: "#1a1a19", image: "./assets/images/splash-icon-dark.png" },
        },
      ],
      "expo-font",
      "expo-secure-store",
      "expo-apple-authentication",
      "expo-web-browser",
      ...(iosUrlScheme ? [["@react-native-google-signin/google-signin", { iosUrlScheme }] as [string, object]] : []),
    ],
    experiments: {
      typedRoutes: true,
      reactCompiler: true,
    },
  });
};

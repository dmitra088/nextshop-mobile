import { render, screen, waitFor } from "@testing-library/react-native";
import { useFonts } from "expo-font";
import * as SecureStore from "expo-secure-store";
import * as SplashScreen from "expo-splash-screen";
import { Text } from "react-native";

import { mockAuth } from "@/data/auth/mock";
import { SESSION_KEY, useSession } from "@/store/session";

import { SplashGate } from "./splash-gate";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));
jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => undefined),
}));

const app = () => (
  <SplashGate>
    <Text>NextShop</Text>
  </SplashGate>
);

describe("SplashGate", () => {
  beforeEach(async () => {
    useSession.setState({ status: "unknown", user: undefined, pendingNext: undefined });
    await SecureStore.deleteItemAsync(SESSION_KEY);
    jest.mocked(useFonts).mockReturnValue([true, null]);
  });

  it("keeps the splash up and renders nothing until the fonts load", async () => {
    jest.mocked(useFonts).mockReturnValue([false, null]);
    const view = await render(app());
    await waitFor(() => expect(useSession.getState().status).toBe("signedOut"));

    expect(screen.queryByText("NextShop")).toBeNull();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();

    jest.mocked(useFonts).mockReturnValue([true, null]);
    await view.rerender(app());

    expect(await screen.findByText("NextShop")).toBeOnTheScreen();
    expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
  });

  it("waits for the stored session before showing the app", async () => {
    const session = await mockAuth.signInWithEmail("priya@example.com", "secret-password");
    await SecureStore.setItemAsync(
      SESSION_KEY,
      JSON.stringify({ token: session.token, user: session.user, provider: "credential" })
    );

    await render(app());

    expect(await screen.findByText("NextShop")).toBeOnTheScreen();
    expect(useSession.getState()).toMatchObject({ status: "signedIn", user: { email: "priya@example.com" } });
  });

  it("opens with system fonts when the fonts fail to load", async () => {
    jest.mocked(useFonts).mockReturnValue([false, new Error("Font file missing")]);

    await render(app());

    expect(await screen.findByText("NextShop")).toBeOnTheScreen();
  });
});

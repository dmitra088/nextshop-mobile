import { act, fireEvent, screen, within } from "expo-router/testing-library";
import { Alert, Platform, type AlertButton } from "react-native";

import { api } from "@/data/api";
import { AppError } from "@/data/errors";
import { EMAIL_NOTE, NAME_REQUIRED, PROFILE_UPDATED } from "@/features/account/profile-screen";
import { useSession } from "@/store/session";
import { renderApp, resetApp, settle, signInWithMockAuth, visibleScreen } from "@/test/router";

async function openProfile() {
  await signInWithMockAuth();
  await renderApp({ initialUrl: "/account/profile" });
  await settle();
  return within(visibleScreen("profile"));
}

async function saveName(name: string) {
  const profile = within(visibleScreen("profile"));
  await fireEvent.changeText(profile.getByLabelText("Name"), name);
  await fireEvent.press(profile.getByRole("button", { name: "Save changes" }));
  await settle();
}

const spyOnAlert = () => jest.spyOn(Alert, "alert").mockImplementation(() => undefined);

const alertButtons = (alert: ReturnType<typeof spyOnAlert>): AlertButton[] => alert.mock.calls[0]?.[2] ?? [];

const iosIt = Platform.OS === "ios" ? it : it.skip;

const androidIt = Platform.OS === "android" ? it : it.skip;

describe("Profile & security", () => {
  beforeEach(resetApp);
  afterEach(() => jest.restoreAllMocks());

  it("saves a new name and greets the shopper with it", async () => {
    const profile = await openProfile();

    expect(profile.getByLabelText("Name")).toHaveDisplayValue("Priya Nair");
    expect(profile.queryByText(PROFILE_UPDATED)).toBeNull();

    await saveName("  Asha Nair ");

    expect(profile.getByText("Profile updated.")).toBeOnTheScreen();
    expect(profile.getByLabelText("Name")).toHaveDisplayValue("Asha Nair");
    expect(useSession.getState().user).toMatchObject({ name: "Asha Nair", firstName: "Asha" });
    expect(
      within(screen.getByTestId("screen-E1", { includeHiddenElements: true })).getByText("Hello, Asha", {
        includeHiddenElements: true,
      })
    ).toBeOnTheScreen();

    await fireEvent.changeText(profile.getByLabelText("Name"), "Asha N");

    expect(profile.queryByText(PROFILE_UPDATED)).toBeNull();
  });

  it("asks for a name instead of saving a blank one", async () => {
    const profile = await openProfile();

    await saveName("   ");

    expect(profile.getByText(NAME_REQUIRED)).toBeOnTheScreen();
    expect(NAME_REQUIRED).toBe("Enter your name.");
    expect(profile.queryByText(PROFILE_UPDATED)).toBeNull();
    expect(useSession.getState().user?.name).toBe("Priya Nair");
  });

  it("shows why a save failed", async () => {
    jest.spyOn(api, "updateProfile").mockRejectedValueOnce(new AppError("network"));
    const profile = await openProfile();

    await saveName("Asha Nair");

    expect(profile.getByText("Can't reach NextShop. Check your connection and try again.")).toBeOnTheScreen();
    expect(profile.queryByText(PROFILE_UPDATED)).toBeNull();
    expect(useSession.getState().user?.name).toBe("Priya Nair");
  });

  it("shows the email read-only with how to change it", async () => {
    const profile = await openProfile();
    const email = profile.getByLabelText("Email");

    expect(email).toHaveDisplayValue("priya@example.com");
    expect(email).toBeDisabled();
    expect(profile.getByText(EMAIL_NOTE)).toBeOnTheScreen();
    expect(EMAIL_NOTE).toBe("Contact support to change the email on your account.");
  });

  iosIt("lists Apple and Google as connected accounts on iOS", async () => {
    const profile = await openProfile();

    expect(profile.getByText("Connected accounts")).toBeOnTheScreen();
    expect(profile.getByLabelText("Apple, Not connected")).toBeOnTheScreen();
    expect(profile.getByLabelText("Google, Not connected")).toBeOnTheScreen();
  });

  androidIt("lists only Google on Android, which has no Sign in with Apple", async () => {
    jest.spyOn(api, "listConnectedAccounts").mockResolvedValue(["apple", "google"]);

    const profile = await openProfile();

    expect(profile.getByText("Connected accounts")).toBeOnTheScreen();
    expect(profile.getByLabelText("Google, Connected")).toBeOnTheScreen();
    expect(profile.queryByText("Apple")).toBeNull();
    expect(profile.queryByLabelText(/^Apple,/)).toBeNull();
  });

  iosIt("marks a provider the account signs in with as connected", async () => {
    jest.spyOn(api, "listConnectedAccounts").mockResolvedValue(["credential", "google"]);

    const profile = await openProfile();

    expect(profile.getByLabelText("Google, Connected")).toBeOnTheScreen();
    expect(profile.getByLabelText("Apple, Not connected")).toBeOnTheScreen();
  });

  it("signs out after the native confirm", async () => {
    const alert = spyOnAlert();
    const profile = await openProfile();

    expect(profile.getByText("Signing out also clears checkout progress on this device.")).toBeOnTheScreen();
    await fireEvent.press(profile.getByRole("button", { name: "Sign out" }));
    await act(async () =>
      alertButtons(alert)
        .find((button) => button.style === "destructive")
        ?.onPress?.()
    );
    await settle();

    expect(alert).toHaveBeenCalledWith(
      "Sign out?",
      "Signing out also clears checkout progress on this device.",
      expect.any(Array),
      { cancelable: true }
    );
    expect(useSession.getState().status).toBe("signedOut");
    expect(screen).toHavePathname("/account");
    expect(visibleScreen("B5")).toBeOnTheScreen();
  });
});

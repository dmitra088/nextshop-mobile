import * as WebBrowser from "expo-web-browser";
import { act, fireEvent, screen } from "expo-router/testing-library";
import { Platform } from "react-native";

import { api } from "@/data/api";
import { appleSignInAvailable, getGoogleIdToken, googleSignInStatus } from "@/data/auth/native";
import { webPage } from "@/data/config";
import { AppError } from "@/data/errors";
import { DEMO_ADDRESS } from "@/data/mock/orders";
import { useCheckout } from "@/store/checkout";
import { useSession } from "@/store/session";
import { expectFocusRequested, lastFocusedInput } from "@/test/focus";
import { goBack, PRIYA, PRIYA_PASSWORD, resetApp, routeTree, settle } from "@/test/router";

import { openSignIn, press, sheet, typeInto } from "./auth-test-utils";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn(async () => ({ type: "opened" })) }));

jest.mock("@/data/auth/native", () => ({
  ...jest.requireActual<typeof import("@/data/auth/native")>("@/data/auth/native"),
  appleSignInAvailable: jest.fn(),
  googleSignInStatus: jest.fn(),
  getGoogleIdToken: jest.fn(),
}));

const realSignInWithEmail = useSession.getState().signInWithEmail;

async function enterCredentials(email: string, password: string) {
  await typeInto("A1", "Email", email);
  await typeInto("A1", "Password", password);
}

describe("SignInScreen", () => {
  beforeEach(async () => {
    await resetApp();
    jest.mocked(appleSignInAvailable).mockResolvedValue(false);
    jest.mocked(googleSignInStatus).mockResolvedValue("not_configured");
    jest.mocked(getGoogleIdToken).mockResolvedValue(null);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    useSession.setState({ signInWithEmail: realSignInWithEmail });
  });

  it("introduces the sheet and closes it without changing anything", async () => {
    const app = await openSignIn("/saved");
    const a1 = sheet("A1");

    expect(a1.getByRole("header", { name: "Sign in to NextShop" })).toBeOnTheScreen();
    expect(a1.getByText("Orders, addresses and returns in one place.")).toBeOnTheScreen();
    expect(a1.getByRole("button", { name: "Continue with Google" })).toBeOnTheScreen();
    expect(a1.getByText("OR USE EMAIL")).toBeOnTheScreen();
    expect(a1.getByLabelText("Email")).toHaveProp("placeholder", "you@example.com");
    expect(a1.getByLabelText("Password")).toHaveProp("placeholder", "Your password");
    expect(a1.getByRole("link", { name: "Forgot password?" })).toBeOnTheScreen();
    expect(a1.getByText("New to NextShop?")).toBeOnTheScreen();
    expect(a1.getByRole("link", { name: "Create an account" })).toBeOnTheScreen();
    expect(
      a1.getByText("Just tracking a parcel? No account needed — track your order with the order number and email.")
    ).toBeOnTheScreen();
    expect(a1.getByRole("link", { name: "track your order" })).toBeOnTheScreen();
    expect(a1.getByText("By continuing you agree to the Terms and Privacy Policy.")).toBeOnTheScreen();
    expect(a1.getByRole("link", { name: "Terms" })).toBeOnTheScreen();
    expect(a1.getByRole("link", { name: "Privacy Policy" })).toBeOnTheScreen();
    expect(a1.queryByText(/RETURNING TO CHECKOUT/)).toBeNull();

    await press("A1", "button", "Close sign in");

    expect(screen).toHavePathname("/");
    expect(routeTree(app)).toBe("(tabs){index}");
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("explains the checkout gate with the step the shopper returns to", async () => {
    useCheckout.getState().setAddress(DEMO_ADDRESS);
    const app = await openSignIn("/checkout/shipping");
    const a1 = sheet("A1");

    expect(a1.getByText("RETURNING TO CHECKOUT · STEP 2 OF 3")).toBeOnTheScreen();
    expect(a1.getByRole("header", { name: "Sign in to check out" })).toBeOnTheScreen();
    expect(
      a1.getByText("Checkout needs an account so orders, addresses and returns stay attached to you.")
    ).toBeOnTheScreen();
    expect(a1.queryByText("Sign in to NextShop")).toBeNull();

    await press("A1", "button", "Close and return to cart");

    expect(routeTree(app)).toBe("(tabs){index}");
    expect(useCheckout.getState().draft.address).toEqual(DEMO_ADDRESS);
  });

  it("starts the gate at step 1 without checkout progress", async () => {
    await openSignIn("/checkout/shipping");

    expect(sheet("A1").getByText("RETURNING TO CHECKOUT · STEP 1 OF 3")).toBeOnTheScreen();
  });

  it("offers Apple only on iOS", async () => {
    jest.mocked(appleSignInAvailable).mockResolvedValue(true);
    await openSignIn();

    expect(sheet("A1").queryByTestId("apple-sign-in") !== null).toBe(Platform.OS === "ios");
  });

  it("hides Apple when the device can't use it", async () => {
    await openSignIn();

    expect(sheet("A1").queryByTestId("apple-sign-in")).toBeNull();
  });

  it("hides Google and the divider without Play Services", async () => {
    jest.mocked(googleSignInStatus).mockResolvedValue("no_play_services");
    await openSignIn();

    expect(sheet("A1").queryByRole("button", { name: "Continue with Google" })).toBeNull();
    expect(sheet("A1").queryByText("OR USE EMAIL")).toBeNull();
  });

  it("explains that Google isn't set up yet", async () => {
    await openSignIn();

    await press("A1", "button", "Continue with Google");

    expect(sheet("A1").getByRole("alert", { name: "Google sign-in isn't set up yet — use email." })).toBeOnTheScreen();
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("disables the other methods while Google is open, and shows nothing when it is cancelled", async () => {
    let closeGoogleSheet: (idToken: string | null) => void = () => undefined;
    jest.mocked(googleSignInStatus).mockResolvedValue("ready");
    jest.mocked(getGoogleIdToken).mockReturnValue(
      new Promise((resolve) => {
        closeGoogleSheet = resolve;
      })
    );
    await openSignIn();
    const a1 = sheet("A1");

    let pressing: Promise<void> = Promise.resolve();
    await act(async () => {
      pressing = fireEvent.press(a1.getByRole("button", { name: "Continue with Google" }));
    });

    expect(a1.getByRole("button", { name: "Connecting to Google…" })).toBeBusy();
    expect(a1.getByRole("button", { name: "Sign in" })).toBeDisabled();
    expect(a1.getByLabelText("Email")).toBeDisabled();
    expect(a1.getByLabelText("Password")).toBeDisabled();

    await act(async () => {
      closeGoogleSheet(null);
      await pressing;
    });

    expect(a1.getByRole("button", { name: "Continue with Google" })).toBeEnabled();
    expect(a1.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(a1.queryByRole("alert")).toBeNull();
  });

  it("checks the email and password before sending", async () => {
    const signIn = jest.spyOn(api, "signInWithEmail");
    await openSignIn();
    await typeInto("A1", "Email", "priya");

    await press("A1", "button", "Sign in");

    expect(sheet("A1").getByText("Enter an email like name@example.com.")).toBeOnTheScreen();
    expect(sheet("A1").getByText("Enter your password.")).toBeOnTheScreen();
    expectFocusRequested(sheet("A1").getByLabelText("Email"));
    expect(sheet("A1").getByLabelText("Password")).not.toHaveProp("autoFocus", true);
    expect(signIn).not.toHaveBeenCalled();
  });

  it("keeps the email, clears and focuses the password after a wrong password", async () => {
    await openSignIn();
    await enterCredentials("priya@example.com", "wrong");
    await fireEvent(sheet("A1").getByLabelText("Password"), "focus");

    await press("A1", "button", "Sign in");

    const a1 = sheet("A1");
    expect(a1.getByLabelText("Email")).toHaveDisplayValue("priya@example.com");
    expect(a1.getByLabelText("Password")).toHaveDisplayValue("");
    expect(a1.getByRole("alert", { name: "That email and password don't match." })).toBeOnTheScreen();
    expect(a1.getByLabelText("Password")).toBeEnabled();
    expectFocusRequested(a1.getByLabelText("Password"));
    expect(a1.getByRole("button", { name: "Sign in" })).toBeEnabled();
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("shows the connection banner when NextShop can't be reached", async () => {
    jest.spyOn(api, "signInWithEmail").mockRejectedValueOnce(new AppError("network"));
    await openSignIn();
    await enterCredentials(PRIYA.email, PRIYA_PASSWORD);

    await press("A1", "button", "Sign in");

    expect(
      sheet("A1").getByRole("alert", { name: "Can't reach NextShop. Check your connection and try again." })
    ).toBeOnTheScreen();
    expect(sheet("A1").getByLabelText("Password")).toHaveDisplayValue(PRIYA_PASSWORD);
  });

  it("signs in with next and leaves the rest to the shell", async () => {
    const signInWithEmail = jest.fn(realSignInWithEmail);
    useSession.setState({ signInWithEmail });
    await openSignIn("/track");
    await enterCredentials(PRIYA.email, PRIYA_PASSWORD);

    await press("A1", "button", "Sign in");

    expect(signInWithEmail).toHaveBeenCalledWith(PRIYA.email, PRIYA_PASSWORD, {
      next: "/track",
      signal: expect.any(AbortSignal),
    });
    expect(useSession.getState().status).toBe("signedIn");
    expect(screen).toHavePathname("/track");
    expect(screen.queryByTestId("screen-A1")).toBeNull();
  });

  it("moves from Email to Password on return and submits from Password", async () => {
    const signIn = jest.spyOn(api, "signInWithEmail");
    await openSignIn();
    await enterCredentials(PRIYA.email, PRIYA_PASSWORD);

    await fireEvent(sheet("A1").getByLabelText("Email"), "submitEditing");
    expect(lastFocusedInput()).toBe("Password");

    expect(sheet("A1").getByLabelText("Password")).toHaveProp("submitBehavior", "submit");
    await fireEvent(sheet("A1").getByLabelText("Password"), "submitEditing");
    await settle();

    expect(signIn).toHaveBeenCalledWith(PRIYA.email, PRIYA_PASSWORD);
  });

  it("carries next and the typed email to Forgot and Create an account", async () => {
    await openSignIn("/saved");
    await typeInto("A1", "Email", " asha@example.com ");

    await press("A1", "link", "Forgot password?");

    expect(screen).toHavePathname("/forgot-password");
    expect(screen).toHaveSearchParams({ email: "asha@example.com", next: "/saved" });
    expect(sheet("A5").getByLabelText("Email")).toHaveDisplayValue("asha@example.com");

    await goBack();
    await press("A1", "link", "Create an account");

    expect(screen).toHavePathname("/register");
    expect(screen).toHaveSearchParams({ next: "/saved" });
  });

  it("closes the sheet and opens Track from the parcel note", async () => {
    const app = await openSignIn("/checkout/shipping");

    await fireEvent.press(sheet("A1").getByText("track your order"));
    await settle();

    expect(screen).toHavePathname("/track");
    expect(routeTree(app)).toBe("(tabs){index},track");
  });

  it("opens the Terms and Privacy Policy on the web", async () => {
    await openSignIn();

    await fireEvent.press(sheet("A1").getByText("Terms"));
    await fireEvent.press(sheet("A1").getByText("Privacy Policy"));

    expect(WebBrowser.openBrowserAsync).toHaveBeenNthCalledWith(1, webPage("/terms"));
    expect(WebBrowser.openBrowserAsync).toHaveBeenNthCalledWith(2, webPage("/privacy"));
  });
});

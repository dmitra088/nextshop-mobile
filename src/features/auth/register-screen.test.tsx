import { screen } from "expo-router/testing-library";

import { api } from "@/data/api";
import { appleSignInAvailable } from "@/data/auth/native";
import { AppError } from "@/data/errors";
import { useSession } from "@/store/session";
import { resetApp, routeTree } from "@/test/router";

import { openSignIn, press, sheet, typeInto } from "./auth-test-utils";

jest.mock("@/data/auth/native", () => ({
  ...jest.requireActual<typeof import("@/data/auth/native")>("@/data/auth/native"),
  appleSignInAvailable: jest.fn(),
}));

async function openRegister(next: string) {
  const app = await openSignIn(next);
  await press("A1", "link", "Create an account");
  return app;
}

async function fillForm(name: string, email: string, password: string) {
  await typeInto("A4", "Full name", name);
  await typeInto("A4", "Email", email);
  await typeInto("A4", "Password", password);
}

describe("RegisterScreen", () => {
  beforeEach(async () => {
    await resetApp();
    jest.mocked(appleSignInAvailable).mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("asks for a name, an email and a long enough password before sending", async () => {
    const register = jest.spyOn(api, "register");
    const app = await openRegister("/track");
    const a4 = sheet("A4");

    expect(routeTree(app)).toBe("(tabs){index},(auth){login,register}");
    expect(a4.getByRole("header", { name: "Create an account" })).toBeOnTheScreen();
    expect(a4.getByText("Track orders, start returns and keep a wishlist across devices.")).toBeOnTheScreen();
    expect(a4.getByText("At least 8 characters.")).toBeOnTheScreen();
    expect(a4.getByLabelText("Password")).toHaveProp("placeholder", "Choose a password");
    expect(a4.getByText("By creating an account you agree to the Terms and Privacy Policy.")).toBeOnTheScreen();
    expect(a4.getByRole("link", { name: "Terms" })).toBeOnTheScreen();
    expect(a4.getByRole("link", { name: "Privacy Policy" })).toBeOnTheScreen();

    await fillForm("Asha Rao", "asha@example.com", "short");
    await press("A4", "button", "Create account");

    expect(
      a4.getByRole("alert", { name: "Enter your name, a valid email and a password of at least 8 characters." })
    ).toBeOnTheScreen();
    expect(register).not.toHaveBeenCalled();
  });

  it("shows the server's message when the email already has an account", async () => {
    jest.spyOn(api, "register").mockRejectedValueOnce(new AppError("exists"));
    await openRegister("/track");
    await fillForm("Asha Rao", "asha@example.com", "long-password");

    await press("A4", "button", "Create account");

    expect(
      sheet("A4").getByRole("alert", { name: "There's already an account with that email. Sign in instead." })
    ).toBeOnTheScreen();
    expect(sheet("A4").getByRole("button", { name: "Create account" })).toBeEnabled();
    expect(useSession.getState().status).toBe("signedOut");
  });

  it("creates the account and continues to next", async () => {
    await openRegister("/track");
    await fillForm("Asha Rao", "asha@example.com", "long-password");

    await press("A4", "button", "Create account");

    expect(useSession.getState()).toMatchObject({ status: "signedIn", user: { name: "Asha Rao" } });
    expect(screen).toHavePathname("/track");
    expect(screen.queryByTestId("screen-A4")).toBeNull();
  });

  it("goes back to sign in from the header and from the prompt", async () => {
    await openRegister("/saved");

    await press("A4", "button", "Back to sign in");

    expect(screen).toHavePathname("/login");
    expect(screen.queryByTestId("screen-A4")).toBeNull();

    await press("A1", "link", "Create an account");
    await press("A4", "link", "Sign in");

    expect(screen).toHavePathname("/login");
    expect(screen).toHaveSearchParams({ next: "/saved" });
  });
});

import { act, fireEvent, screen } from "expo-router/testing-library";

import { api } from "@/data/api";
import { appleSignInAvailable } from "@/data/auth/native";
import { AppError } from "@/data/errors";
import { expectFocusRequested } from "@/test/focus";
import { resetApp } from "@/test/router";

import { openSignIn, press, sheet, typeInto } from "./auth-test-utils";

jest.mock("@/data/auth/native", () => ({
  ...jest.requireActual<typeof import("@/data/auth/native")>("@/data/auth/native"),
  appleSignInAvailable: jest.fn(),
}));

const RESET_SENT = "If there's an account for that email, a reset link is on its way. It expires in one hour.";

async function openReset(email?: string) {
  await openSignIn("/saved");
  if (email) await typeInto("A1", "Email", email);
  await press("A1", "link", "Forgot password?");
}

describe("ForgotPasswordScreen", () => {
  beforeEach(async () => {
    await resetApp();
    jest.mocked(appleSignInAvailable).mockResolvedValue(false);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("prefills the email from sign in and replaces the form with the confirmation", async () => {
    const requestReset = jest.spyOn(api, "requestPasswordReset");
    await openReset("priya@example.com");
    const a5 = sheet("A5");

    expect(a5.getByRole("header", { name: "Reset your password" })).toBeOnTheScreen();
    expect(
      a5.getByText("Enter the email you signed up with and we'll send you a link to choose a new password.")
    ).toBeOnTheScreen();
    expect(a5.getByLabelText("Email")).toHaveDisplayValue("priya@example.com");

    await press("A5", "button", "Send reset link");

    expect(requestReset).toHaveBeenCalledWith("priya@example.com");
    expect(a5.getByText(RESET_SENT)).toBeOnTheScreen();
    expect(a5.queryByLabelText("Email")).toBeNull();
    expect(a5.queryByRole("button", { name: "Send reset link" })).toBeNull();
    expect(a5.getByRole("link", { name: "Back to sign in" })).toBeOnTheScreen();
  });

  it("shows the connection banner and keeps the form when the request fails", async () => {
    jest.spyOn(api, "requestPasswordReset").mockRejectedValueOnce(new AppError("network"));
    await openReset("priya@example.com");

    await press("A5", "button", "Send reset link");

    const a5 = sheet("A5");
    expect(
      a5.getByRole("alert", { name: "Can't reach NextShop. Check your connection and try again." })
    ).toBeOnTheScreen();
    expect(a5.queryByText(RESET_SENT)).toBeNull();
    expect(a5.getByLabelText("Email")).toHaveDisplayValue("priya@example.com");
  });

  it("asks for a valid email before sending", async () => {
    const requestReset = jest.spyOn(api, "requestPasswordReset");
    await openReset();
    expect(sheet("A5").getByLabelText("Email")).toHaveProp("submitBehavior", "submit");

    await press("A5", "button", "Send reset link");

    expect(sheet("A5").getByText("Enter an email like name@example.com.")).toBeOnTheScreen();
    expectFocusRequested(sheet("A5").getByLabelText("Email"));
    expect(requestReset).not.toHaveBeenCalled();
  });

  it("focuses the email again once it is editable after the server rejects it", async () => {
    let rejectReset: (error: AppError) => void = () => undefined;
    jest.spyOn(api, "requestPasswordReset").mockReturnValueOnce(
      new Promise((_resolve, reject) => {
        rejectReset = reject;
      })
    );
    await openReset("priya@example.com");
    await fireEvent(sheet("A5").getByLabelText("Email"), "focus");

    let sending: Promise<void> = Promise.resolve();
    await act(async () => {
      sending = fireEvent.press(sheet("A5").getByRole("button", { name: "Send reset link" }));
    });
    expect(sheet("A5").getByLabelText("Email")).toBeDisabled();

    await act(async () => {
      rejectReset(new AppError("validation", { message: "Enter an email like name@example.com." }));
      await sending;
    });

    const email = sheet("A5").getByLabelText("Email");
    expect(sheet("A5").getByText("Enter an email like name@example.com.")).toBeOnTheScreen();
    expect(email).toBeEnabled();
    expectFocusRequested(email);
  });

  it("goes back to sign in", async () => {
    await openReset("priya@example.com");

    await press("A5", "link", "Back to sign in");

    expect(screen).toHavePathname("/login");
    expect(screen.queryByTestId("screen-A5")).toBeNull();
  });
});

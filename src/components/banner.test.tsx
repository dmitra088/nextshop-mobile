import { screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { renderWithTheme } from "@/test/render";

import { Banner } from "./banner";

describe("Banner", () => {
  it("announces an error banner as an alert", async () => {
    await renderWithTheme(<Banner tone="error">That email and password don’t match.</Banner>);

    expect(screen.getByRole("alert", { name: "That email and password don’t match." })).toBeOnTheScreen();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith("That email and password don’t match.");
  });

  it("keeps an info banner out of the alert role", async () => {
    const message = "If there’s an account for that email, a reset link is on its way. It expires in one hour.";
    await renderWithTheme(<Banner tone="info">{message}</Banner>);

    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByText(message)).toBeOnTheScreen();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith(message);
  });
});

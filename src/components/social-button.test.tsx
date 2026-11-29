import { fireEvent, screen } from "@testing-library/react-native";
import { Platform } from "react-native";

import { renderWithTheme } from "@/test/render";

import { SocialButton } from "./social-button";

describe("SocialButton", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("continues with Google", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<SocialButton provider="google" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Continue with Google" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows Google progress and blocks presses while loading", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<SocialButton provider="google" loading onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Connecting to Google…" });
    expect(button).toBeBusy();

    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

  it("renders no Apple button on Android", async () => {
    jest.replaceProperty(Platform, "OS", "android");

    const view = await renderWithTheme(<SocialButton provider="apple" onPress={jest.fn()} />);

    expect(view.toJSON()).toBeNull();
  });
});

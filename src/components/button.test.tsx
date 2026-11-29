import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { Button } from "./button";

describe("Button", () => {
  it("calls onPress when pressed", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Sign in" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows the progressive label and ignores presses while loading", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Sign in" loadingLabel="Signing in…" loading onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Signing in…" });
    expect(screen.getByText("Signing in…")).toBeOnTheScreen();
    expect(screen.queryByText("Sign in")).toBeNull();
    expect(button).toBeBusy();
    expect(button).toBeDisabled();

    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });

  it("does not fire when disabled", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button label="Review order" variant="secondary" disabled onPress={onPress} />);

    const button = screen.getByRole("button", { name: "Review order" });
    expect(button).toBeDisabled();

    await fireEvent.press(button);

    expect(onPress).not.toHaveBeenCalled();
  });
});

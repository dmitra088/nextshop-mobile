import { screen } from "@testing-library/react-native";
import { Animated } from "react-native";
import { useKeyboardAnimation } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { space } from "@/theme/tokens";
import { renderWithTheme } from "@/test/render";

import { CheckoutBottomBar, translateYAboveKeyboard } from "./checkout-bottom-bar";

const GESTURE_BAR = 24;

const FULL_KEYBOARD = 336;

const SCREEN = { x: 0, y: 0, width: 412, height: 915 };

function openKeyboard(height: number) {
  jest.mocked(useKeyboardAnimation).mockReturnValue({
    progress: new Animated.Value(1),
    height: Animated.multiply(new Animated.Value(height), -1),
  });
}

async function renderBar() {
  await renderWithTheme(
    <SafeAreaProvider initialMetrics={{ frame: SCREEN, insets: { top: 0, left: 0, right: 0, bottom: GESTURE_BAR } }}>
      <CheckoutBottomBar label="Continue to payment" onPress={jest.fn()} />
    </SafeAreaProvider>
  );
  return screen.getByTestId("checkout-bottom-bar");
}

describe("translateYAboveKeyboard", () => {
  it("leaves the bar in place for a keyboard that takes no height, open or closed", () => {
    expect(translateYAboveKeyboard(0, GESTURE_BAR)).toBe(0);
  });

  it("leaves the bar in place while the keyboard stays within the bottom inset", () => {
    expect(translateYAboveKeyboard(GESTURE_BAR / 2, GESTURE_BAR)).toBe(0);
    expect(translateYAboveKeyboard(GESTURE_BAR, GESTURE_BAR)).toBe(0);
  });

  it("raises the bar by the part of the keyboard above the bottom inset", () => {
    expect(translateYAboveKeyboard(FULL_KEYBOARD, GESTURE_BAR)).toBe(GESTURE_BAR - FULL_KEYBOARD);
    expect(translateYAboveKeyboard(FULL_KEYBOARD, 0)).toBe(-FULL_KEYBOARD);
  });
});

describe("CheckoutBottomBar", () => {
  it("stays above the gesture bar when an open keyboard takes no height", async () => {
    openKeyboard(0);

    const bar = await renderBar();

    expect(bar).toHaveStyle({ paddingBottom: space[3] + GESTURE_BAR, transform: [{ translateY: 0 }] });
    expect(screen.getByRole("button", { name: "Continue to payment" })).toBeOnTheScreen();
  });

  it.each([GESTURE_BAR / 2, GESTURE_BAR, GESTURE_BAR + 1, GESTURE_BAR + 100])(
    "follows a %d dp keyboard",
    async (height) => {
      openKeyboard(height);

      const bar = await renderBar();

      expect(bar).toHaveStyle({ transform: [{ translateY: translateYAboveKeyboard(height, GESTURE_BAR) }] });
    }
  );

  it("rides on top of a full keyboard as it did before", async () => {
    openKeyboard(FULL_KEYBOARD);

    const bar = await renderBar();

    expect(bar).toHaveStyle({ transform: [{ translateY: GESTURE_BAR - FULL_KEYBOARD }] });
  });
});

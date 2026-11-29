import { fireEvent, render, screen } from "@testing-library/react-native";
import * as SplashScreen from "expo-splash-screen";

import { useSettings } from "@/store/settings";
import { palette } from "@/theme/tokens";

import { AppErrorBoundary } from "./app-error-boundary";

jest.mock("expo-splash-screen", () => ({ hideAsync: jest.fn(async () => undefined) }));

describe("AppErrorBoundary", () => {
  it("hides the splash, follows the appearance setting and retries", async () => {
    useSettings.setState({ appearance: "dark" });
    const retry = jest.fn(async () => undefined);

    await render(<AppErrorBoundary error={new Error("boom")} retry={retry} />);

    expect(SplashScreen.hideAsync).toHaveBeenCalled();
    expect(screen.getByTestId("screen-error")).toHaveStyle({ backgroundColor: palette.dark.card });
    expect(screen.getByText("Something went wrong.")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Try again" }));

    expect(retry).toHaveBeenCalledTimes(1);
    useSettings.setState({ appearance: "system" });
  });
});

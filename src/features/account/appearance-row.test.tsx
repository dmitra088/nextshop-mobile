import { fireEvent, screen } from "@testing-library/react-native";

import { useSettings } from "@/store/settings";
import { renderWithTheme } from "@/test/render";

import { appearanceLabel, AppearanceRow } from "./appearance-row";

describe("AppearanceRow", () => {
  beforeEach(() => {
    useSettings.setState({ appearance: "system" });
  });

  it("shows the current appearance and switches it from the sheet", async () => {
    await renderWithTheme(<AppearanceRow />);

    expect(screen.getByRole("button", { name: "Appearance, System" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Appearance, System" }));
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();

    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));

    expect(useSettings.getState().appearance).toBe("dark");
    expect(screen.getByRole("button", { name: "Appearance, Dark" })).toBeOnTheScreen();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("names every appearance", () => {
    expect(appearanceLabel("system")).toBe("System");
    expect(appearanceLabel("light")).toBe("Light");
    expect(appearanceLabel("dark")).toBe("Dark");
  });
});

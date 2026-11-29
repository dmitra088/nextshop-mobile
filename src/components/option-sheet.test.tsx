import { fireEvent, screen } from "@testing-library/react-native";

import type { Appearance } from "@/domain/types";
import { renderWithTheme } from "@/test/render";

import { OptionSheet } from "./option-sheet";

const OPTIONS: { value: Appearance; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

describe("OptionSheet", () => {
  it("checks the current value and reports a new choice before closing", async () => {
    const onSelect = jest.fn();
    const onClose = jest.fn();
    await renderWithTheme(
      <OptionSheet visible title="Appearance" options={OPTIONS} value="system" onSelect={onSelect} onClose={onClose} />
    );

    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "Dark" })).not.toBeChecked();

    await fireEvent.press(screen.getByRole("radio", { name: "Dark" }));

    expect(onSelect).toHaveBeenCalledWith("dark");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes from the close button or a tap on the scrim", async () => {
    const onClose = jest.fn();
    await renderWithTheme(
      <OptionSheet visible title="Sort" options={OPTIONS} value={undefined} onSelect={jest.fn()} onClose={onClose} />
    );

    expect(screen.getAllByRole("button", { name: "Close" })).toHaveLength(1);

    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    for (const target of screen.getAllByRole("button", { name: "Close", includeHiddenElements: true })) {
      await fireEvent.press(target);
    }

    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("renders nothing while hidden", async () => {
    await renderWithTheme(
      <OptionSheet
        visible={false}
        title="Sort"
        options={OPTIONS}
        value="light"
        onSelect={jest.fn()}
        onClose={jest.fn()}
      />
    );

    expect(screen.queryByRole("radio")).toBeNull();
  });
});

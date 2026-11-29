import { fireEvent, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";

import { renderWithTheme } from "@/test/render";

import { Toast } from "./toast";

describe("Toast", () => {
  it("shows the text, announces it and runs the action", async () => {
    const onAction = jest.fn();
    await renderWithTheme(
      <Toast visible text="Studio Over-Ear Monitor added to cart" actionLabel="View cart" onAction={onAction} />
    );

    expect(screen.getByText("Studio Over-Ear Monitor added to cart")).toBeOnTheScreen();
    expect(AccessibilityInfo.announceForAccessibility).toHaveBeenCalledWith("Studio Over-Ear Monitor added to cart");

    await fireEvent.press(screen.getByRole("button", { name: "View cart" }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("renders nothing until it becomes visible", async () => {
    const view = await renderWithTheme(<Toast visible={false} text="Saved" />);

    expect(screen.queryByText("Saved")).toBeNull();

    await view.rerender(<Toast visible text="Saved" actionLabel="View saved" onAction={jest.fn()} />);

    expect(screen.getByText("Saved")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "View saved" })).toBeOnTheScreen();
  });

  it("omits the action without a handler", async () => {
    await renderWithTheme(<Toast visible text="Removed from Saved" actionLabel="Undo" />);

    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
});

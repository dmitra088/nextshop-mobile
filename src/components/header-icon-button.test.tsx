import { fireEvent, screen } from "@testing-library/react-native";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";

import { renderWithTheme } from "@/test/render";

import { HeaderIconButton } from "./header-icon-button";

describe("HeaderIconButton", () => {
  it("reads the badge count with the label and keeps working as it grows", async () => {
    const onPress = jest.fn();
    const view = await renderWithTheme(
      <HeaderIconButton icon={ShoppingBag} accessibilityLabel="Cart" badge={2} onPress={onPress} />
    );

    await fireEvent.press(screen.getByRole("button", { name: "Cart, 2 items" }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await view.rerender(<HeaderIconButton icon={ShoppingBag} accessibilityLabel="Cart" badge={3} onPress={onPress} />);

    expect(screen.getByRole("button", { name: "Cart, 3 items" })).toBeOnTheScreen();
  });

  it("uses the plain label without a badge", async () => {
    await renderWithTheme(<HeaderIconButton icon={ShoppingBag} accessibilityLabel="Cart" onPress={jest.fn()} />);

    expect(screen.getByRole("button", { name: "Cart" })).toBeOnTheScreen();
  });
});

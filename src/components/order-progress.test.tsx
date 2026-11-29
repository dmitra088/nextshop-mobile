import { screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { OrderProgress } from "./order-progress";

describe("OrderProgress", () => {
  it.each([
    ["processing", "Order placed", 1],
    ["in-transit", "Shipped", 2],
    ["delivered", "Delivered", 3],
  ] as const)("reads %s as reaching %s", async (status, label, now) => {
    await renderWithTheme(<OrderProgress order={{ status }} />);

    const progress = screen.getByLabelText(`Order progress: ${label}`);
    expect(progress).toHaveAccessibilityValue({ min: 1, max: 3, now });
    expect(screen.getByText("Order placed")).toBeOnTheScreen();
    expect(screen.getByText("Delivered")).toBeOnTheScreen();
  });
});

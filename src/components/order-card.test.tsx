import { fireEvent, screen } from "@testing-library/react-native";

import type { Order } from "@/domain/types";
import { renderWithTheme } from "@/test/render";

import { OrderCard } from "./order-card";
import { SmallButton } from "./small-button";

const ORDER: Order = {
  id: "1001",
  email: "priya@example.com",
  placedAt: "2026-09-02",
  status: "delivered",
  deliveryDate: "2026-09-06",
  items: [
    { productId: "1", name: "Studio Over-Ear Monitor, matte black", colour: "Matte black", qty: 1, price: 248 },
    { productId: "15", name: "Braided USB-C Cable, 2 m", qty: 1, price: 18 },
  ],
  subtotal: 266,
  tax: 21.28,
  total: 287.28,
  payment: "Card ending 4242",
  shipTo: {
    name: "Priya Nair",
    line1: "41 Residency Rd",
    city: "Bengaluru",
    postcode: "560025",
    phone: "+91 98450 01234",
  },
};

describe("OrderCard", () => {
  it("shows the meta strip, status, first item and actions in the full variant", async () => {
    const onPress = jest.fn();
    const onBuyAgain = jest.fn();
    await renderWithTheme(
      <OrderCard
        order={ORDER}
        onPress={onPress}
        actions={<SmallButton label="Buy again" onPress={onBuyAgain} style={{ flex: 1 }} />}
      />
    );

    expect(screen.getByLabelText("Order 1001, placed 2 Sep 2026, total $287.28")).toBeOnTheScreen();
    expect(screen.getByText("Delivered 6 Sep")).toBeOnTheScreen();
    expect(screen.getByText("Studio Over-Ear Monitor")).toBeOnTheScreen();
    expect(screen.getByText("Matte black · Qty 1 · $248.00 · +1 more item")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^View order 1001/ }));
    await fireEvent.press(screen.getByRole("button", { name: "Buy again" }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onBuyAgain).toHaveBeenCalledTimes(1);
  });

  it("opens the order from anywhere on the compact card", async () => {
    const onPress = jest.fn();
    await renderWithTheme(
      <OrderCard
        order={{ ...ORDER, status: "in-transit", deliveryDate: "2026-09-17" }}
        variant="compact"
        onPress={onPress}
      />
    );

    expect(screen.getByText("In transit · arrives Thu 17 Sep")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: /^Order 1001, placed 2 Sep 2026, total \$287\.28/ }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

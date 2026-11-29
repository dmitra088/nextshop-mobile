import { fireEvent, screen } from "@testing-library/react-native";

import type { Product } from "@/domain/types";
import { renderWithTheme } from "@/test/render";

import { ProductCard } from "./product-card";

const MONITOR: Product = {
  id: "1",
  name: "Studio Over-Ear Monitor, matte black",
  brand: "Aurelis Audio",
  price: 248,
  compareAt: 299,
  rating: 4.4,
  reviews: 1284,
  path: ["electronics", "audio", "headphones"],
  colours: [{ name: "Matte black", hex: "#171717" }],
  status: "active",
  stock: 12,
};

describe("ProductCard", () => {
  it("shows the sale badge with a minus sign and the price for screen readers", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<ProductCard product={MONITOR} onPress={onPress} />);

    expect(screen.getByText("−17%")).toBeOnTheScreen();
    expect(screen.getByText("Aurelis Audio")).toBeOnTheScreen();

    const card = screen.getByRole("button", {
      name: /^Studio Over-Ear Monitor, matte black, Now \$248\.00, was \$299\.00/,
    });
    await fireEvent.press(card);

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("toggles the heart label with the saved state", async () => {
    const onToggleSave = jest.fn();
    const view = await renderWithTheme(
      <ProductCard product={MONITOR} saved={false} onPress={jest.fn()} onToggleSave={onToggleSave} />
    );

    await fireEvent.press(screen.getByRole("button", { name: "Save Studio Over-Ear Monitor, matte black" }));
    expect(onToggleSave).toHaveBeenCalledTimes(1);

    await view.rerender(<ProductCard product={MONITOR} saved onPress={jest.fn()} onToggleSave={onToggleSave} />);

    expect(
      screen.getByRole("button", { name: "Remove Studio Over-Ear Monitor, matte black from Saved" })
    ).toBeOnTheScreen();
  });

  it("leaves out the badge, brand and heart in a carousel card without a discount", async () => {
    await renderWithTheme(
      <ProductCard product={{ ...MONITOR, compareAt: undefined }} variant="carousel" onPress={jest.fn()} />
    );

    expect(screen.queryByText("−17%")).toBeNull();
    expect(screen.queryByText("Aurelis Audio")).toBeNull();
    expect(screen.queryByRole("button", { name: /^Save / })).toBeNull();
    expect(screen.getByRole("button", { name: "Studio Over-Ear Monitor, matte black, $248.00" })).toBeOnTheScreen();
  });
});

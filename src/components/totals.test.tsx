import { screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { Totals } from "./totals";

describe("Totals", () => {
  it("lists subtotal, free delivery, tax and the total", async () => {
    await renderWithTheme(<Totals subtotal={266} tax={21.28} total={287.28} />);

    expect(screen.getByLabelText("Subtotal, $266.00")).toBeOnTheScreen();
    expect(screen.getByLabelText("Delivery, Free")).toBeOnTheScreen();
    expect(screen.getByLabelText("Tax (8%), $21.28")).toBeOnTheScreen();
    expect(screen.getByLabelText("Total, $287.28")).toBeOnTheScreen();
  });
});

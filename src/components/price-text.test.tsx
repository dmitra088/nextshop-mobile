import { screen } from "@testing-library/react-native";

import { palette } from "@/theme/tokens";
import { renderWithTheme } from "@/test/render";

import { PriceText } from "./price-text";
import { SaleBadge } from "./sale-badge";

describe("PriceText", () => {
  it("reads the sale as one label and strikes through the old price", async () => {
    await renderWithTheme(<PriceText price={248} compareAt={299} />);

    expect(screen.getByLabelText("Now $248.00, was $299.00")).toBeOnTheScreen();
    expect(screen.getByText("$299.00", { includeHiddenElements: true })).toHaveStyle({
      textDecorationLine: "line-through",
      color: palette.light.subtle,
    });
  });

  it("leaves out a compare-at price that isn't higher", async () => {
    await renderWithTheme(<PriceText price={248} compareAt={248} />);

    expect(screen.getByLabelText("$248.00")).toBeOnTheScreen();
    expect(screen.queryByText("$248.00", { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByTestId("price-text-prices", { includeHiddenElements: true }).children).toHaveLength(1);
  });

  it("keeps only the prices in the baseline row and puts the badge beside it on the price line", async () => {
    await renderWithTheme(
      <PriceText
        size="product"
        price={248}
        compareAt={299}
        accessible={false}
        trailing={<SaleBadge variant="save" percent={17} />}
      />
    );

    const prices = screen.getByTestId("price-text-prices");
    expect(prices).toHaveStyle({ flexDirection: "row", alignItems: "baseline" });
    expect(prices).toHaveTextContent("$248.00$299.00");
    const badge = screen.getByLabelText("17% off");
    expect(prices).not.toContainElement(badge);
    expect(badge.parent).toHaveStyle({ alignSelf: "flex-end" });
  });
});

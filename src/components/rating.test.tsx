import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { Rating } from "./rating";

describe("Rating", () => {
  it("draws rounded stars with the review count and reads a full sentence", async () => {
    await renderWithTheme(<Rating rating={4.4} reviews={1284} />);

    expect(screen.getByText("★★★★☆ 1,284")).toBeOnTheScreen();
    expect(screen.getByLabelText("Rated 4.4 out of 5, 1,284 reviews")).toBeOnTheScreen();
  });

  it("underlines only the review count in the full variant", async () => {
    await renderWithTheme(<Rating rating={4.4} reviews={1284} variant="full" />);

    expect(screen.getByText("★★★★☆ 4.4 · 1,284 reviews")).not.toHaveStyle({ textDecorationLine: "underline" });
    expect(screen.getByText("1,284 reviews")).toHaveStyle({ textDecorationLine: "underline" });
  });

  it("links the full variant to the reviews", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Rating rating={4.6} reviews={1} variant="full" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("link", { name: "Rated 4.6 out of 5, 1 review" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["full", 18],
    ["compact", 16],
  ] as const)("gives the %s link a 44 dp target", async (variant, lineHeight) => {
    await renderWithTheme(<Rating rating={4.4} reviews={1284} variant={variant} onPress={jest.fn()} />);

    const slop = (44 - lineHeight) / 2;
    expect(screen.getByRole("link")).toHaveProp("hitSlop", { top: slop, bottom: slop });
  });
});

import { fireEvent, screen } from "@testing-library/react-native";

import { renderWithTheme } from "@/test/render";

import { Rating } from "./rating";

describe("Rating", () => {
  it("draws rounded stars with the review count and reads a full sentence", async () => {
    await renderWithTheme(<Rating rating={4.4} reviews={1284} />);

    expect(screen.getByText("★★★★☆ 1,284")).toBeOnTheScreen();
    expect(screen.getByLabelText("Rated 4.4 out of 5, 1,284 reviews")).toBeOnTheScreen();
  });

  it("links the full variant to the reviews", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Rating rating={4.6} reviews={1} variant="full" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("link", { name: "Rated 4.6 out of 5, 1 review" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

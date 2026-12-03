import { fireEvent, screen } from "@testing-library/react-native";

import { MAX_SEARCH_LENGTH } from "@/lib/search";
import { renderWithTheme } from "@/test/render";

import { SearchField } from "./search-field";

describe("SearchField", () => {
  it("opens search from the pressable field", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<SearchField mode="pressable" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("button", { name: "Search" }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Search 5,000+ products")).toBeOnTheScreen();
  });

  it("stops typing at the longest query the catalog accepts", async () => {
    await renderWithTheme(<SearchField mode="input" value="" onChangeText={jest.fn()} />);

    expect(screen.getByLabelText("Search products")).toHaveProp("maxLength", MAX_SEARCH_LENGTH);
  });

  it("clears the query from the clear button", async () => {
    const onChangeText = jest.fn();
    await renderWithTheme(<SearchField mode="input" value="headphones" onChangeText={onChangeText} />);

    await fireEvent.press(screen.getByRole("button", { name: "Clear search" }));

    expect(onChangeText).toHaveBeenCalledWith("");
  });
});

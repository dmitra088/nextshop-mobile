import { fireEvent, screen } from "@testing-library/react-native";
import { View } from "react-native";

import { fonts, size } from "@/theme/tokens";
import { renderWithTheme } from "@/test/render";

import { SectionHeader } from "./section-header";
import { Text } from "./text";
import { TextLink } from "./text-link";

const LINK_SIZES = [
  [12.5, 18],
  [13, 16],
  [13.5, 19],
  [14, 20],
] as const;

describe("TextLink", () => {
  it("calls onPress from its label", async () => {
    const onPress = jest.fn();
    await renderWithTheme(<TextLink label="Back to sign in" onPress={onPress} />);

    await fireEvent.press(screen.getByRole("link", { name: "Back to sign in" }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each(LINK_SIZES)("keeps a 44 dp target at size %d", async (linkSize, lineHeight) => {
    await renderWithTheme(<TextLink label="Change" size={linkSize} onPress={jest.fn()} />);

    const slop = (size.hitTarget - lineHeight) / 2;
    expect(screen.getByRole("link", { name: "Change" })).toHaveProp(
      "hitSlop",
      expect.objectContaining({ top: slop, bottom: slop })
    );
    expect(screen.getByText("Change")).toHaveStyle({ fontSize: linkSize, lineHeight });
  });

  it("sets a regular weight for links inside body copy", async () => {
    await renderWithTheme(
      <Text>
        {"By continuing you agree to the "}
        <TextLink inline weight="regular" label="Terms" onPress={jest.fn()} />
      </Text>
    );

    expect(screen.getByRole("link", { name: "Terms" })).toHaveStyle({ fontFamily: fonts.regular });
  });

  it("follows the alignment of the row it sits in", async () => {
    await renderWithTheme(
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <TextLink label="Forgot?" onPress={jest.fn()} />
      </View>
    );

    expect(screen.getByRole("link", { name: "Forgot?" })).not.toHaveStyle({ alignSelf: "flex-start" });
  });

  it("lines a section header action up with the title", async () => {
    await renderWithTheme(<SectionHeader title="Shop by department" actionLabel="See all" onAction={jest.fn()} />);

    expect(screen.getByRole("link", { name: "See all" })).not.toHaveStyle({ alignSelf: "flex-start" });
  });
});

import { fireEvent, screen } from "@testing-library/react-native";
import { View } from "react-native";

import * as tokens from "@/theme/tokens";
import { renderWithTheme } from "@/test/render";

import { SectionHeader } from "./section-header";
import { LinkedText, TextLink, type LinkedTextPart } from "./text-link";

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

    const slop = (tokens.size.hitTarget - lineHeight) / 2;
    expect(screen.getByRole("link", { name: "Change" })).toHaveProp(
      "hitSlop",
      expect.objectContaining({ top: slop, bottom: slop })
    );
    expect(screen.getByText("Change")).toHaveStyle({ fontSize: linkSize, lineHeight });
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

describe("LinkedText", () => {
  const legalParts = (openTerms = jest.fn(), openPrivacy = jest.fn()): LinkedTextPart[] => [
    "By continuing you agree to the ",
    { link: "Terms", onPress: openTerms },
    " and ",
    { link: "Privacy Policy", onPress: openPrivacy },
    ".",
  ];

  it("lays the sentence out as one text, so it wraps and reads like the copy around it", async () => {
    await renderWithTheme(<LinkedText variant="caption" color="subtle" align="center" parts={legalParts()} />);

    expect(screen.getByText("By continuing you agree to the Terms and Privacy Policy.")).toHaveStyle({
      fontSize: tokens.type.caption.fontSize,
      lineHeight: tokens.type.caption.lineHeight,
      color: tokens.palette.light.subtle,
      textAlign: "center",
    });
  });

  it("underlines each link in the link colour and weight at the sentence's size", async () => {
    await renderWithTheme(
      <LinkedText
        size={{ fontSize: 13, lineHeight: 19 }}
        linkColor="subtle"
        linkWeight="regular"
        parts={legalParts()}
      />
    );

    for (const name of ["Terms", "Privacy Policy"]) {
      expect(screen.getByRole("link", { name })).toHaveStyle({
        textDecorationLine: "underline",
        color: tokens.palette.light.subtle,
        fontFamily: tokens.fonts.regular,
        fontSize: 13,
        lineHeight: 19,
      });
    }
  });

  it("opens the link that was pressed", async () => {
    const openTerms = jest.fn();
    const openPrivacy = jest.fn();
    await renderWithTheme(<LinkedText variant="caption" parts={legalParts(openTerms, openPrivacy)} />);

    await fireEvent.press(screen.getByRole("link", { name: "Privacy Policy" }));

    expect(openPrivacy).toHaveBeenCalledTimes(1);
    expect(openTerms).not.toHaveBeenCalled();
  });

  it("styles a highlighted phrase on its own", async () => {
    await renderWithTheme(
      <LinkedText
        color="muted"
        parts={[{ text: "Just tracking a parcel?", font: "semibold", color: "ink" }, " No account needed"]}
      />
    );

    expect(screen.getByText("Just tracking a parcel?")).toHaveStyle({
      fontFamily: tokens.fonts.semibold,
      color: tokens.palette.light.ink,
    });
    expect(screen.getByText("Just tracking a parcel? No account needed")).toHaveStyle({
      fontFamily: tokens.fonts.regular,
      color: tokens.palette.light.muted,
    });
  });
});

import { render, screen } from "@testing-library/react-native";
import { Platform } from "react-native";

import type { Appearance } from "@/domain/types";
import { ThemeProvider } from "@/theme/theme-provider";
import { palette } from "@/theme/tokens";

import { Text, type TextProps } from "./text";

const androidIt = Platform.OS === "android" ? it : it.skip;
const iosIt = Platform.OS === "ios" ? it : it.skip;

function Prices({ appearance, compareAt = "$310.00" }: { appearance: Appearance; compareAt?: string }) {
  return (
    <ThemeProvider appearance={appearance}>
      <Text>$248.00</Text>
      <Text color="subtle" decoration="line-through">
        {compareAt}
      </Text>
    </ThemeProvider>
  );
}

function Sentence({ appearance = "light", link = "Your orders" }: { appearance?: Appearance; link?: string }) {
  return (
    <ThemeProvider appearance={appearance}>
      <Text>
        {"Start one from "}
        <Text decoration="underline">{link}</Text>.
      </Text>
    </ThemeProvider>
  );
}

function Struck(props: TextProps) {
  return (
    <ThemeProvider appearance="light">
      <Text decoration="line-through" {...props}>
        $310.00
      </Text>
    </ThemeProvider>
  );
}

describe("Text", () => {
  it("draws the decoration it is given in the theme's colour", async () => {
    await render(<Prices appearance="dark" />);

    expect(screen.getByText("$310.00")).toHaveStyle({
      textDecorationLine: "line-through",
      color: palette.dark.subtle,
    });
    expect(screen.getByText("$248.00")).not.toHaveStyle({ textDecorationLine: "line-through" });
  });

  androidIt(
    "draws decorated text as a new view after a theme or text change, so Android redraws the line",
    async () => {
      const { rerender } = await render(<Prices appearance="light" />);
      const plain = screen.getByText("$248.00");
      const struck = screen.getByText("$310.00");

      await rerender(<Prices appearance="dark" />);

      expect(screen.getByText("$248.00")).toBe(plain);
      expect(screen.getByText("$310.00")).not.toBe(struck);
      const darkStruck = screen.getByText("$310.00");

      await rerender(<Prices appearance="dark" compareAt="$320.00" />);

      expect(screen.getByText("$320.00")).not.toBe(darkStruck);
      expect(screen.getByText("$248.00")).toBe(plain);
    }
  );

  androidIt("draws a sentence as a new view when its decorated part changes", async () => {
    const { rerender } = await render(<Sentence />);
    const light = screen.getByText("Start one from Your orders.");

    await rerender(<Sentence appearance="dark" />);

    const dark = screen.getByText("Start one from Your orders.");
    expect(dark).not.toBe(light);

    await rerender(<Sentence appearance="dark" link="Your returns" />);

    expect(screen.getByText("Start one from Your returns.")).not.toBe(dark);
  });

  androidIt.each([
    ["the decoration", { decoration: "underline" }],
    ["the font", { font: "semibold" }],
    ["a colour from its style", { style: { color: palette.light.deal } }],
  ] as const)("draws decorated text as a new view when %s changes", async (_change, props) => {
    const { rerender } = await render(<Struck />);
    const before = screen.getByText("$310.00");

    await rerender(<Struck {...props} />);

    expect(screen.getByText("$310.00")).not.toBe(before);
  });

  androidIt("keeps decorated text in place when nothing it draws changes", async () => {
    const { rerender } = await render(<Sentence />);
    const before = screen.getByText("Start one from Your orders.");

    await rerender(<Sentence />);

    expect(screen.getByText("Start one from Your orders.")).toBe(before);
  });

  iosIt("updates decorated text in place on iOS", async () => {
    const { rerender } = await render(<Prices appearance="light" />);
    const struck = screen.getByText("$310.00");

    await rerender(<Prices appearance="dark" />);

    expect(screen.getByText("$310.00")).toBe(struck);
  });

  iosIt("updates a sentence with a decorated part in place on iOS", async () => {
    const { rerender } = await render(<Sentence />);
    const paragraph = screen.getByText("Start one from Your orders.");

    await rerender(<Sentence appearance="dark" />);

    expect(screen.getByText("Start one from Your orders.")).toBe(paragraph);
  });
});

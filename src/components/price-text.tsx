import type { ReactNode } from "react";
import { View, type StyleProp, type TextStyle, type ViewStyle } from "react-native";

import { money } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { priceLabel } from "./accessibility-labels";
import { Text } from "./text";

type PriceSize = "card" | "product" | "line";

type PriceTextProps = {
  price: number;
  compareAt?: number;
  size?: PriceSize;
  trailing?: ReactNode;
  accessible?: boolean;
  style?: StyleProp<ViewStyle>;
};

const COMPARE_STYLE: Record<PriceSize, TextStyle> = {
  card: { fontSize: 12.5, lineHeight: 17 },
  product: { fontSize: 14, lineHeight: 18 },
  line: { fontSize: 12.5, lineHeight: 17 },
};

export function PriceText({ price, compareAt, size = "card", trailing, accessible = true, style }: PriceTextProps) {
  const theme = useTheme();
  const priceStyle: TextStyle =
    size === "product"
      ? theme.type.price
      : { fontFamily: theme.fonts.semibold, fontSize: 15, lineHeight: size === "line" ? 19 : 20 };

  return (
    <View
      accessible={accessible}
      accessibilityLabel={accessible ? priceLabel(price, compareAt) : undefined}
      style={[
        {
          flexDirection: "row",
          alignItems: "baseline",
          flexWrap: "wrap",
          gap: size === "product" ? theme.space[2.5] : theme.space[1.5],
        },
        style,
      ]}
    >
      <Text style={priceStyle}>{money(price)}</Text>
      {compareAt !== undefined && compareAt > price ? (
        <Text color="subtle" style={[COMPARE_STYLE[size], { textDecorationLine: "line-through" }]}>
          {money(compareAt)}
        </Text>
      ) : null}
      {trailing}
    </View>
  );
}

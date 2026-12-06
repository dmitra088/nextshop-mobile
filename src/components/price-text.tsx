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
  const gap = size === "product" ? theme.space[2.5] : theme.space[1.5];
  const priceStyle: TextStyle =
    size === "product"
      ? theme.type.price
      : { fontFamily: theme.fonts.semibold, fontSize: 15, lineHeight: size === "line" ? 19 : 20 };

  return (
    <View
      accessible={accessible}
      accessibilityLabel={accessible ? priceLabel(price, compareAt) : undefined}
      style={[{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap }, style]}
    >
      <View
        testID="price-text-prices"
        style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", flexShrink: 1, gap }}
      >
        <Text style={priceStyle}>{money(price)}</Text>
        {compareAt !== undefined && compareAt > price ? (
          <Text color="subtle" decoration="line-through" style={COMPARE_STYLE[size]}>
            {money(compareAt)}
          </Text>
        ) : null}
      </View>
      {trailing ? <View style={{ alignSelf: "flex-end" }}>{trailing}</View> : null}
    </View>
  );
}

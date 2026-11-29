import { View, type StyleProp, type ViewStyle } from "react-native";

import { TAX_RATE } from "@/domain/cart";
import { money } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type TotalsProps = {
  subtotal: number;
  tax: number;
  total: number;
  style?: StyleProp<ViewStyle>;
};

const TAX_LABEL = `Tax (${Math.round(TAX_RATE * 100)}%)`;

export function Totals({ subtotal, tax, total, style }: TotalsProps) {
  const theme = useTheme();
  return (
    <View style={[{ gap: theme.space[2] }, style]}>
      <TotalsRow label="Subtotal" value={money(subtotal)} />
      <TotalsRow label="Delivery" value="Free" />
      <TotalsRow label={TAX_LABEL} value={money(tax)} />
      <View
        accessible
        accessibilityLabel={`Total, ${money(total)}`}
        style={{
          flexDirection: "row",
          alignItems: "baseline",
          paddingTop: theme.space[3],
          marginTop: theme.space[0.5],
          borderTopWidth: 1,
          borderTopColor: theme.c.line3,
        }}
      >
        <Text font="semibold" style={{ flex: 1, fontSize: 15, lineHeight: 20 }}>
          Total
        </Text>
        <Text font="semibold" style={{ fontSize: 19, lineHeight: 24, letterSpacing: -0.38 }}>
          {money(total)}
        </Text>
      </View>
    </View>
  );
}

function TotalsRow({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}, ${value}`} style={{ flexDirection: "row", alignItems: "baseline" }}>
      <Text variant="callout" color="muted" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="callout">{value}</Text>
    </View>
  );
}

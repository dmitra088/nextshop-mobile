import ChevronDown from "lucide-react-native/icons/chevron-down";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";
import { useState } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { money, pluralize } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { OrderItemRow } from "./order-item-row";
import { Text } from "./text";
import { Totals } from "./totals";

export type SummaryLine = {
  key: string;
  name: string;
  meta?: string;
  total: number;
  imageUrl?: string;
};

type SummaryToggleProps = {
  count: number;
  subtotal: number;
  tax: number;
  total: number;
  lines: readonly SummaryLine[];
  defaultExpanded?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function SummaryToggle({
  count,
  subtotal,
  tax,
  total,
  lines,
  defaultExpanded = false,
  style,
}: SummaryToggleProps) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(defaultExpanded);
  const summary = `Order summary · ${pluralize(count, "item")}`;

  return (
    <View style={[{ backgroundColor: theme.c.canvas, borderBottomWidth: 1, borderBottomColor: theme.c.line1 }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Order summary, ${pluralize(count, "item")}, ${money(total)}`}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded((value) => !value)}
        style={({ pressed }) => ({
          minHeight: theme.size.control,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[2.5],
          paddingHorizontal: theme.size.screenX,
          backgroundColor: pressed ? theme.c.wash : "transparent",
        })}
      >
        <Icon icon={ShoppingBag} size={18} color="muted" />
        <Text variant="callout" numberOfLines={1} style={{ flex: 1 }}>
          {summary}
        </Text>
        <Text variant="callout" font="semibold">
          {money(total)}
        </Text>
        <Icon icon={ChevronDown} size={18} style={{ transform: [{ rotate: expanded ? "180deg" : "0deg" }] }} />
      </Pressable>
      {expanded ? (
        <View
          style={{
            gap: theme.space[3],
            paddingTop: theme.space[1],
            paddingBottom: theme.space[4],
            paddingHorizontal: theme.size.screenX,
          }}
        >
          {lines.map((line) => (
            <OrderItemRow
              key={line.key}
              name={line.name}
              meta={line.meta}
              total={line.total}
              imageUrl={line.imageUrl}
              thumb={44}
            />
          ))}
          <Totals subtotal={subtotal} tax={tax} total={total} style={{ marginTop: theme.space[1] }} />
        </View>
      ) : null}
    </View>
  );
}

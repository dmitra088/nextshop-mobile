import { View, type StyleProp, type ViewStyle } from "react-native";

import { ORDER_PROGRESS, PROGRESS_LABELS } from "@/domain/orders";
import type { Order } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type OrderProgressProps = { order: Pick<Order, "status">; style?: StyleProp<ViewStyle> };

export function OrderProgress({ order, style }: OrderProgressProps) {
  const theme = useTheme();
  const reached = ORDER_PROGRESS[order.status];
  const steps = PROGRESS_LABELS.map((label, index) => ({ label, reached: index < reached }));
  const current = PROGRESS_LABELS[reached - 1] ?? PROGRESS_LABELS[0];

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Order progress: ${current}`}
      accessibilityValue={{ min: 1, max: PROGRESS_LABELS.length, now: reached }}
      style={[{ gap: theme.space[2] }, style]}
    >
      <View style={{ flexDirection: "row", gap: theme.space[1.5] }}>
        {steps.map((step) => (
          <View
            key={step.label}
            style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: step.reached ? theme.c.ink : theme.c.line2 }}
          />
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: theme.space[1.5] }}>
        {steps.map((step) => (
          <Text
            key={step.label}
            variant="caption"
            color={step.reached ? "ink" : "subtle"}
            font={step.reached ? "medium" : "regular"}
            style={{ flex: 1 }}
          >
            {step.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

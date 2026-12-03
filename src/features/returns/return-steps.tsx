import { View } from "react-native";

import { Text } from "@/components/text";
import { RETURN_STEPS } from "@/domain/orders";
import { useTheme } from "@/theme/use-theme";

export function ReturnSteps() {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: theme.space[6], rowGap: theme.space[2] }}>
      {RETURN_STEPS.map((step, index) => (
        <View
          key={step}
          accessible
          accessibilityLabel={`Step ${index + 1} of ${RETURN_STEPS.length}, ${step}`}
          style={{ flexDirection: "row", alignItems: "center", gap: theme.space[2] }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: theme.radius.round,
              borderWidth: 1,
              borderColor: theme.c.line4,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text color="muted" style={{ fontSize: 11, lineHeight: 14 }}>
              {String(index + 1)}
            </Text>
          </View>
          <Text variant="label" color="muted">
            {step}
          </Text>
        </View>
      ))}
    </View>
  );
}

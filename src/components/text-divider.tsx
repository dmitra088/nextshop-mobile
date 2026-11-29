import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type TextDividerProps = { label: string; style?: StyleProp<ViewStyle> };

export function TextDivider({ label, style }: TextDividerProps) {
  const { c, space } = useTheme();
  const rule = { flex: 1, height: 1, backgroundColor: c.line2 };
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: space[3.5] }, style]}>
      <View style={rule} />
      <Text variant="overline" color="subtle">
        {label}
      </Text>
      <View style={rule} />
    </View>
  );
}

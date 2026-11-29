import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function Chip({ label, selected = false, onPress, accessibilityLabel, style, testID }: ChipProps) {
  const theme = useTheme();
  const { c } = theme;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: theme.size.hitTarget,
          paddingHorizontal: theme.space[4],
          borderRadius: theme.radius.chip,
          borderWidth: 1,
          borderColor: selected ? c.ink : c.line3,
          backgroundColor: selected ? (pressed ? c.inkPressed : c.ink) : pressed ? c.wash : c.card,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Text
        color={selected ? "onInk" : "ink"}
        font={selected ? "semibold" : "medium"}
        maxFontSizeMultiplier={1.3}
        numberOfLines={1}
        style={{ fontSize: 14, lineHeight: 18 }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

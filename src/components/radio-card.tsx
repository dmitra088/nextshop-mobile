import type { ReactNode } from "react";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

type RadioCardProps = {
  title: string;
  note?: string;
  selected: boolean;
  onPress: () => void;
  children?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function RadioCard({
  title,
  note,
  selected,
  onPress,
  children,
  accessibilityLabel,
  style,
  testID,
}: RadioCardProps) {
  const theme = useTheme();
  const { c } = theme;

  return (
    <View
      testID={testID}
      style={[
        {
          borderWidth: selected ? 1.5 : 1,
          borderColor: selected ? c.ink : c.line2,
          borderRadius: theme.radius.card,
          paddingHorizontal: theme.space[3.5],
        },
        selected && children ? { paddingBottom: theme.space[3.5] } : null,
        style,
      ]}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityLabel={accessibilityLabel ?? [title, note].filter(Boolean).join(", ")}
        accessibilityState={{ checked: selected }}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 52,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[3],
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            borderWidth: selected ? 6 : 1.5,
            borderColor: selected ? c.ink : c.line4,
          }}
        />
        <Text
          color={selected ? "ink" : "muted"}
          font={selected ? "medium" : "regular"}
          style={{ flex: 1, lineHeight: 20 }}
        >
          {title}
        </Text>
        {note ? (
          <Text variant="caption" color="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
            {note}
          </Text>
        ) : null}
      </Pressable>
      {selected && children ? (
        <View style={{ gap: theme.space[3], paddingTop: theme.space[0.5] }}>{children}</View>
      ) : null}
    </View>
  );
}

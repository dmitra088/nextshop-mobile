import type { LucideIcon } from "lucide-react-native";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type ListRowProps = {
  icon: LucideIcon;
  title: string;
  note?: string;
  value?: string;
  onPress: () => void;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ListRow({ icon, title, note, value, onPress, accessibilityHint, style, testID }: ListRowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, value, note].filter(Boolean).join(", ")}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          minHeight: 56,
          flexDirection: "row",
          alignItems: "center",
          gap: theme.space[3.5],
          paddingVertical: theme.space[2],
          paddingHorizontal: theme.size.screenX,
          borderBottomWidth: 1,
          borderBottomColor: theme.c.line1,
          backgroundColor: pressed ? theme.c.wash : "transparent",
        },
        style,
      ]}
    >
      <Icon icon={icon} size={21} color="muted" />
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[0.5] }}>
        <Text style={{ lineHeight: 20 }}>{title}</Text>
        {note ? (
          <Text variant="footnote" color="muted">
            {note}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text variant="callout" color="muted">
          {value}
        </Text>
      ) : null}
      <Icon icon={ChevronRight} size={18} color="faint" />
    </Pressable>
  );
}

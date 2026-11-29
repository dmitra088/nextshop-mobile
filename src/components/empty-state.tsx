import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Icon } from "./icon";
import { Text } from "./text";

type EmptyStateProps = {
  message: string;
  icon?: LucideIcon;
  actions?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function EmptyState({ message, icon, actions, style, testID }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      style={[
        {
          alignItems: "center",
          gap: theme.space[4],
          paddingVertical: theme.space[8],
          paddingHorizontal: theme.size.sheetX,
        },
        style,
      ]}
    >
      {icon ? <Icon icon={icon} size={32} color="muted" /> : null}
      <Text color="muted" style={{ textAlign: "center" }}>
        {message}
      </Text>
      {actions ? <View style={{ alignSelf: "stretch", gap: theme.space[2.5] }}>{actions}</View> : null}
    </View>
  );
}

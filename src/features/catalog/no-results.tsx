import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

type NoResultsProps = { title: string; body: string; actions?: ReactNode };

export function NoResults({ title, body, actions }: NoResultsProps) {
  const theme = useTheme();
  return (
    <View style={{ paddingHorizontal: theme.size.screenX }}>
      <View
        style={{
          gap: theme.space[2.5],
          paddingHorizontal: theme.space[5],
          paddingVertical: theme.space[6],
          borderWidth: 1,
          borderColor: theme.c.line2,
          borderRadius: theme.radius.card,
        }}
      >
        <Text variant="headline" accessibilityRole="header">
          {title}
        </Text>
        <Text variant="callout" color="muted">
          {body}
        </Text>
        {actions ? <View style={{ gap: theme.space[2.5], marginTop: theme.space[1.5] }}>{actions}</View> : null}
      </View>
    </View>
  );
}

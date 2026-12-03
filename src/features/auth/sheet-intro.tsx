import { View } from "react-native";

import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

type SheetIntroProps = { overline?: string; title: string; blurb: string };

export function SheetIntro({ overline, title, blurb }: SheetIntroProps) {
  const theme = useTheme();

  return (
    <View style={{ gap: theme.space[2] }}>
      {overline ? (
        <Text variant="overline" color="accent" style={{ marginBottom: theme.space[0.5] }}>
          {overline}
        </Text>
      ) : null}
      <Text variant="display" accessibilityRole="header">
        {title}
      </Text>
      <Text color="muted">{blurb}</Text>
    </View>
  );
}

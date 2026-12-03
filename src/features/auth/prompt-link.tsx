import { View } from "react-native";

import { Text } from "@/components/text";
import { TextLink } from "@/components/text-link";
import { useTheme } from "@/theme/use-theme";

type PromptLinkProps = { prompt: string; label: string; onPress: () => void };

export function PromptLink({ prompt, label, onPress }: PromptLinkProps) {
  const theme = useTheme();

  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: theme.space[1] }}>
      <Text variant="callout" color="muted">
        {prompt}
      </Text>
      <TextLink label={label} weight="semibold" onPress={onPress} />
    </View>
  );
}

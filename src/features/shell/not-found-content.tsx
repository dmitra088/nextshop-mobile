import { View } from "react-native";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useTheme } from "@/theme/use-theme";

export function NotFoundContent({ onSearch }: { onSearch: () => void }) {
  const theme = useTheme();
  const openRoute = useOpenRoute();

  return (
    <View style={{ gap: theme.space[4], paddingHorizontal: theme.size.screenX, paddingVertical: theme.space[8] }}>
      <Text variant="overline" color="subtle">
        404
      </Text>
      <Text variant="display" accessibilityRole="header">
        {"We couldn't find that page."}
      </Text>
      <Text color="muted">It may have moved, or the link may be mistyped.</Text>
      <Button label="Go to the home page" onPress={() => openRoute("/")} style={{ marginTop: theme.space[1] }} />
      <Button label="Search products" variant="secondary" onPress={onSearch} />
    </View>
  );
}

import { useRouter } from "expo-router";
import { ScrollView } from "react-native";

import { Button } from "@/components/button";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useTheme } from "@/theme/use-theme";

export function NotFoundScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();

  return (
    <Screen edges={["top", "bottom"]} testID="screen-not-found">
      <ScrollView
        contentContainerStyle={{
          gap: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingVertical: theme.space[8],
        }}
      >
        <Text variant="overline" color="subtle">
          404
        </Text>
        <Text variant="display" accessibilityRole="header">
          {"We couldn't find that page."}
        </Text>
        <Text color="muted">It may have moved, or the link may be mistyped.</Text>
        <Button label="Go to the home page" onPress={() => openRoute("/")} style={{ marginTop: theme.space[1] }} />
        <Button label="Search products" variant="secondary" onPress={() => router.replace("/search")} />
      </ScrollView>
    </Screen>
  );
}

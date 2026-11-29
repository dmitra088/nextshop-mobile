import { View } from "react-native";

import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { useTheme } from "@/theme/use-theme";

type PlaceholderScreenProps = { code: string; title: string };

export function PlaceholderScreen({ code, title }: PlaceholderScreenProps) {
  const theme = useTheme();
  return (
    <Screen testID={`screen-${code}`}>
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: theme.size.screenX,
        }}
      >
        <Text variant="title" accessibilityRole="header" style={{ textAlign: "center" }}>
          {`${code} · ${title}`}
        </Text>
      </View>
    </Screen>
  );
}

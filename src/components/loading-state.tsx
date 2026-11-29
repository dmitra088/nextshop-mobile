import { ActivityIndicator, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

type LoadingStateProps = { label?: string; style?: StyleProp<ViewStyle>; testID?: string };

export function LoadingState({ label = "Loading", style, testID }: LoadingStateProps) {
  const theme = useTheme();
  return (
    <View
      testID={testID}
      style={[{ flex: 1, alignItems: "center", justifyContent: "center", padding: theme.space[8] }, style]}
    >
      <ActivityIndicator color={theme.c.muted} accessibilityLabel={label} />
    </View>
  );
}

import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { Button } from "./button";
import { Text } from "./text";

type ErrorStateProps = {
  onRetry: () => void;
  message?: string;
  retrying?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function ErrorState({
  onRetry,
  message = "Something went wrong.",
  retrying = false,
  style,
  testID,
}: ErrorStateProps) {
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
      <Text color="muted" accessibilityRole="alert" style={{ textAlign: "center" }}>
        {message}
      </Text>
      <Button variant="secondary" label="Try again" loading={retrying} onPress={onRetry} />
    </View>
  );
}

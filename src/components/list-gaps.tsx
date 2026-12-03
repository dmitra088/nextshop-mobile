import { View } from "react-native";

import { useTheme } from "@/theme/use-theme";

export function CardGap() {
  const theme = useTheme();
  return <View style={{ height: theme.space[4] }} />;
}

export function RowGap() {
  const theme = useTheme();
  return <View style={{ height: theme.space[2.5] }} />;
}

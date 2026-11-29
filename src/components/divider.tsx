import { View, type StyleProp, type ViewStyle } from "react-native";

import type { ColorName } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

type DividerProps = {
  color?: ColorName;
  inset?: number;
  vertical?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Divider({ color = "line1", inset = 0, vertical = false, style }: DividerProps) {
  const { c } = useTheme();
  const line: ViewStyle = vertical
    ? { width: 1, alignSelf: "stretch", marginVertical: inset }
    : { height: 1, alignSelf: "stretch", marginHorizontal: inset };
  return <View accessible={false} style={[line, { backgroundColor: c[color] }, style]} />;
}

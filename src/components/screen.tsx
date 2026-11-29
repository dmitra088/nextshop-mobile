import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { SafeAreaView, type Edges } from "react-native-safe-area-context";

import type { ColorName } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

type ScreenProps = {
  children: ReactNode;
  edges?: Edges;
  background?: ColorName;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const TOP_EDGE: Edges = ["top"];

export function Screen({ children, edges = TOP_EDGE, background = "card", style, testID }: ScreenProps) {
  const { c } = useTheme();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: c[background] }, style]} testID={testID}>
      {children}
    </SafeAreaView>
  );
}

import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

type SwatchProps = {
  name: string;
  hex: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const DISC = 30;
const RING = 2;

export function Swatch({ name, hex, selected, onPress, style, testID }: SwatchProps) {
  const theme = useTheme();
  const { c } = theme;
  const outer = DISC + RING * 4;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected }}
      onPress={onPress}
      testID={testID}
      style={[
        { width: theme.size.hitTarget, height: theme.size.hitTarget, alignItems: "center", justifyContent: "center" },
        style,
      ]}
    >
      <View
        style={{
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth: RING,
          borderColor: selected ? c.ink : "transparent",
          backgroundColor: selected ? c.card : "transparent",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: DISC,
            height: DISC,
            borderRadius: DISC / 2,
            backgroundColor: hex,
            borderWidth: selected ? 0 : 1,
            borderColor: c.line3,
          }}
        />
      </View>
    </Pressable>
  );
}

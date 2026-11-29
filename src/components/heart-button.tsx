import Heart from "lucide-react-native/icons/heart";
import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { heartLabel } from "./accessibility-labels";
import { Icon } from "./icon";

type HeartButtonProps = {
  saved: boolean;
  name: string;
  onPress: () => void;
  variant?: "disc" | "bar" | "plain";
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

export function HeartButton({ saved, name, onPress, variant = "disc", style, testID }: HeartButtonProps) {
  const theme = useTheme();
  const { c } = theme;
  const bar = variant === "bar";
  const iconSize = variant === "disc" ? 17 : variant === "bar" ? 21 : theme.size.icon;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={heartLabel(saved, name)}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        {
          width: bar ? 52 : theme.size.hitTarget,
          height: bar ? theme.size.control : theme.size.hitTarget,
          alignItems: "center",
          justifyContent: "center",
        },
        bar && {
          borderWidth: 1,
          borderColor: c.line3,
          borderRadius: theme.radius.button,
          backgroundColor: pressed ? c.wash : c.card,
        },
        variant === "plain" && {
          borderRadius: theme.size.hitTarget / 2,
          backgroundColor: pressed ? c.wash : "transparent",
        },
        style,
      ]}
    >
      {({ pressed }) =>
        variant === "disc" ? (
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: c.line2,
              backgroundColor: pressed ? c.wash : c.card,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon icon={Heart} size={iconSize} fill={saved ? "ink" : undefined} />
          </View>
        ) : (
          <Icon icon={Heart} size={iconSize} fill={saved ? "ink" : undefined} />
        )
      }
    </Pressable>
  );
}

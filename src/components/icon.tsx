import type { LucideIcon } from "lucide-react-native";
import type { StyleProp, ViewStyle } from "react-native";

import { iconStroke, size as sizes, type ColorName } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export type IconProps = {
  icon: LucideIcon;
  size?: number;
  color?: ColorName;
  fill?: ColorName;
  style?: StyleProp<ViewStyle>;
};

export function Icon({ icon: Glyph, size = sizes.icon, color = "ink", fill, style }: IconProps) {
  const { c } = useTheme();
  return (
    <Glyph
      size={size}
      color={c[color]}
      fill={fill ? c[fill] : "none"}
      strokeWidth={iconStroke}
      style={style}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}

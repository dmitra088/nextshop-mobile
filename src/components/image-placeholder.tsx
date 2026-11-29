import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";

import { useTheme } from "@/theme/use-theme";

import { Text } from "./text";

export type ImagePlaceholderProps = {
  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;
  radius?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

const STRIPE_REACH = 640;
const THUMBNAIL_MAX = 64;

function stripePath(band: number) {
  const step = band * Math.SQRT2;
  const segments: string[] = [];
  for (let start = 0; start < STRIPE_REACH * 2; start += step * 2) {
    const end = start + step;
    segments.push(
      `M${start} 0L${end} 0L${end - STRIPE_REACH} ${STRIPE_REACH}L${start - STRIPE_REACH} ${STRIPE_REACH}Z`
    );
  }
  return segments.join("");
}

const STRIPES = { regular: stripePath(9), small: stripePath(6) };

const isThumbnail = (width: DimensionValue | undefined, height: DimensionValue | undefined) =>
  typeof width === "number" && typeof height === "number" && Math.min(width, height) <= THUMBNAIL_MAX;

export function ImagePlaceholder({ width, height, aspectRatio, radius, label, style }: ImagePlaceholderProps) {
  const theme = useTheme();
  const path = isThumbnail(width, height) ? STRIPES.small : STRIPES.regular;

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        {
          width,
          height,
          aspectRatio,
          borderRadius: radius ?? theme.radius.button,
          overflow: "hidden",
          backgroundColor: theme.c.stripeAlt,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Path d={path} fill={theme.c.stripe} />
      </Svg>
      {label ? (
        <Text
          variant="overline"
          color="subtle"
          maxFontSizeMultiplier={1.3}
          style={{ fontSize: 10, lineHeight: 12, letterSpacing: 0.8 }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

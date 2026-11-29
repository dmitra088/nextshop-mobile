import { Image } from "expo-image";
import { View, type DimensionValue, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/use-theme";

import { ImagePlaceholder } from "./image-placeholder";

type ProductImageProps = {
  imageUrl?: string;
  size?: number;
  width?: DimensionValue;
  height?: DimensionValue;
  aspectRatio?: number;
  radius?: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

const THUMBNAIL_MAX = 64;

export function ProductImage({
  imageUrl,
  size,
  width = size,
  height = size,
  aspectRatio,
  radius,
  label,
  style,
}: ProductImageProps) {
  const theme = useTheme();
  const small = typeof width === "number" && typeof height === "number" && Math.min(width, height) <= THUMBNAIL_MAX;
  const corner = radius ?? (small ? theme.radius.input : theme.radius.button);

  if (!imageUrl) {
    return (
      <ImagePlaceholder
        width={width}
        height={height}
        aspectRatio={aspectRatio}
        radius={corner}
        label={label}
        style={style}
      />
    );
  }

  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[
        { width, height, aspectRatio, borderRadius: corner, overflow: "hidden", backgroundColor: theme.c.stripe },
        style,
      ]}
    >
      <Image
        source={{ uri: imageUrl }}
        contentFit="cover"
        transition={150}
        recyclingKey={imageUrl}
        style={{ width: "100%", height: "100%" }}
        accessible={false}
      />
    </View>
  );
}

import { Pressable, View, type StyleProp, type ViewStyle } from "react-native";

import { discountPercent } from "@/domain/product";
import type { Product } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

import { priceLabel, ratingLabel } from "./accessibility-labels";
import { HeartButton } from "./heart-button";
import { PriceText } from "./price-text";
import { ProductImage } from "./product-image";
import { Rating } from "./rating";
import { SaleBadge } from "./sale-badge";
import { Text } from "./text";

type ProductCardProps = {
  product: Product;
  variant?: "grid" | "carousel";
  saved?: boolean;
  onPress: () => void;
  onToggleSave?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
};

const CAROUSEL_WIDTH = 156;

export function ProductCard({
  product,
  variant = "grid",
  saved = false,
  onPress,
  onToggleSave,
  style,
  testID,
}: ProductCardProps) {
  const theme = useTheme();
  const grid = variant === "grid";
  const percent = discountPercent(product);
  const label = [
    product.name,
    priceLabel(product.price, product.compareAt),
    grid ? ratingLabel(product.rating, product.reviews) : undefined,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <View style={[grid ? { flex: 1, minWidth: 0 } : { width: CAROUSEL_WIDTH }, style]} testID={testID}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        style={({ pressed }) => [{ gap: theme.space[2] }, pressed && { opacity: 0.85 }]}
      >
        <View>
          <ProductImage
            imageUrl={product.imageUrl}
            width={grid ? "100%" : CAROUSEL_WIDTH}
            height={grid ? undefined : CAROUSEL_WIDTH}
            aspectRatio={grid ? 1 : undefined}
          />
          {percent > 0 ? (
            <SaleBadge
              percent={percent}
              accessible={false}
              style={{ position: "absolute", left: theme.space[2], top: theme.space[2] }}
            />
          ) : null}
        </View>
        <View style={{ gap: grid ? 3 : theme.space[1] }}>
          {grid ? (
            <Text variant="caption" color="subtle" numberOfLines={1}>
              {product.brand}
            </Text>
          ) : null}
          <Text variant="cardName" numberOfLines={2}>
            {product.name}
          </Text>
          {grid ? <Rating rating={product.rating} reviews={product.reviews} accessible={false} /> : null}
          <PriceText price={product.price} compareAt={product.compareAt} accessible={false} />
        </View>
      </Pressable>
      {onToggleSave ? (
        <HeartButton
          saved={saved}
          name={product.name}
          onPress={onToggleSave}
          style={{ position: "absolute", top: 0, right: 0 }}
        />
      ) : null}
    </View>
  );
}

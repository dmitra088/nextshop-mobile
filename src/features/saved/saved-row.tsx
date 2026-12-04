import { Pressable, View } from "react-native";

import { HeartButton } from "@/components/heart-button";
import { ImagePlaceholder } from "@/components/image-placeholder";
import { PriceText } from "@/components/price-text";
import { ProductImage } from "@/components/product-image";
import { SmallButton } from "@/components/small-button";
import { Text } from "@/components/text";
import { isBuyable, UNAVAILABLE_PRODUCT, unavailableLabel } from "@/domain/product";
import type { Product } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

const THUMB = 88;
const NAME_LINE_HEIGHT = 19;

function useRowStyle() {
  const theme = useTheme();
  return {
    flexDirection: "row",
    gap: theme.space[3.5],
    paddingVertical: theme.space[4],
    paddingHorizontal: theme.size.screenX,
    borderBottomWidth: 1,
    borderBottomColor: theme.c.line1,
  } as const;
}

type SavedRowProps = {
  product: Product;
  onOpen: () => void;
  onAddToCart: () => void;
  onRemove: () => void;
};

export function SavedRow({ product, onOpen, onAddToCart, onRemove }: SavedRowProps) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  const nameSlop = Math.max(0, (theme.size.hitTarget - NAME_LINE_HEIGHT) / 2);

  return (
    <View style={rowStyle}>
      <Pressable
        onPress={onOpen}
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={({ pressed }) => pressed && { opacity: 0.85 }}
      >
        <ProductImage imageUrl={product.imageUrl} size={THUMB} radius={theme.radius.button} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[1] }}>
        <Text variant="caption" color="subtle" numberOfLines={1}>
          {product.brand}
        </Text>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel={product.name}
          onPress={onOpen}
          hitSlop={{ top: nameSlop, bottom: nameSlop }}
          style={({ pressed }) => [{ alignSelf: "flex-start" }, pressed && { opacity: 0.6 }]}
        >
          <Text variant="cardName" numberOfLines={2}>
            {product.name}
          </Text>
        </Pressable>
        <PriceText price={product.price} compareAt={product.compareAt} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: theme.space[2], marginTop: theme.space[2] }}>
          {isBuyable(product) ? (
            <SmallButton label="Add to cart" accessibilityLabel={`Add ${product.name} to cart`} onPress={onAddToCart} />
          ) : (
            <Text variant="footnote" font="medium" color="deal">
              {unavailableLabel(product)}
            </Text>
          )}
          <HeartButton saved variant="plain" name={product.name} onPress={onRemove} style={{ marginLeft: "auto" }} />
        </View>
      </View>
    </View>
  );
}

type UnavailableSavedRowProps = { onRemove: () => void };

export function UnavailableSavedRow({ onRemove }: UnavailableSavedRowProps) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  return (
    <View style={rowStyle}>
      <ImagePlaceholder width={THUMB} height={THUMB} radius={theme.radius.button} />
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[2], justifyContent: "center" }}>
        <Text variant="cardName" color="muted">
          {UNAVAILABLE_PRODUCT}
        </Text>
        <SmallButton
          label="Remove"
          accessibilityLabel="Remove unavailable product from Saved"
          onPress={onRemove}
          style={{ alignSelf: "flex-start" }}
        />
      </View>
    </View>
  );
}

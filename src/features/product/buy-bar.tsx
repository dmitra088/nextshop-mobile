import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { HeartButton } from "@/components/heart-button";
import type { Product } from "@/domain/types";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import { useToggleSaved } from "@/hooks/use-toggle-saved";
import { money } from "@/lib/format";
import { size, space } from "@/theme/tokens";
import { useTheme } from "@/theme/use-theme";

export const BUY_BAR_HEIGHT = size.control + space[3] * 2;

const OUT_OF_STOCK_LABEL = "Out of stock";

const addToCartLabel = (product: Pick<Product, "price">) => `Add to cart · ${money(product.price)}`;

type BuyBarProps = { product: Product; colour?: string; soldOut: boolean };

export function BuyBar({ product, colour, soldOut }: BuyBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const addToCart = useAddToCart();
  const { isSaved, toggle } = useToggleSaved();

  return (
    <View
      style={{
        flexDirection: "row",
        gap: theme.space[2.5],
        paddingTop: theme.space[3],
        paddingHorizontal: theme.size.screenX,
        paddingBottom: theme.space[3] + insets.bottom,
        borderTopWidth: 1,
        borderTopColor: theme.c.line2,
        backgroundColor: theme.c.card,
      }}
    >
      <HeartButton variant="bar" saved={isSaved(product.id)} name={product.name} onPress={() => toggle(product)} />
      <Button
        label={soldOut ? OUT_OF_STOCK_LABEL : addToCartLabel(product)}
        disabled={soldOut}
        onPress={() => addToCart(product, { colour })}
        style={{ flex: 1 }}
      />
    </View>
  );
}

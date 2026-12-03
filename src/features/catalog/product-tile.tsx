import { useRouter } from "expo-router";
import type { StyleProp, ViewStyle } from "react-native";

import { ProductCard } from "@/components/product-card";
import type { Product } from "@/domain/types";
import { useToggleSaved } from "@/hooks/use-toggle-saved";

type ProductTileProps = { product: Product; variant?: "grid" | "carousel"; style?: StyleProp<ViewStyle> };

export function ProductTile({ product, variant = "grid", style }: ProductTileProps) {
  const router = useRouter();
  const { isSaved, toggle } = useToggleSaved();

  return (
    <ProductCard
      product={product}
      variant={variant}
      saved={isSaved(product.id)}
      onPress={() => router.push({ pathname: "/products/[id]", params: { id: product.id } })}
      onToggleSave={() => toggle(product)}
      style={style}
    />
  );
}

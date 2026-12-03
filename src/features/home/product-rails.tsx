import { FlatList, View } from "react-native";

import { ImagePlaceholder } from "@/components/image-placeholder";
import type { Product } from "@/domain/types";
import { ProductTile } from "@/features/catalog/product-tile";
import { useTheme } from "@/theme/use-theme";

const CAROUSEL_CARD = 156;
const CAROUSEL_FIRST_BATCH = 4;
const SKELETON_CARDS = ["one", "two", "three"] as const;

const productKey = (product: Product) => product.id;

type ProductListProps = { products: readonly Product[]; testID?: string };

export function ProductCarousel({ products, testID }: ProductListProps) {
  const theme = useTheme();
  return (
    <FlatList
      horizontal
      data={products}
      keyExtractor={productKey}
      renderItem={({ item }) => <ProductTile product={item} variant="carousel" />}
      initialNumToRender={CAROUSEL_FIRST_BATCH}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: theme.space[3], paddingHorizontal: theme.size.screenX }}
      testID={testID}
    />
  );
}

function pairsOf(products: readonly Product[]) {
  return products.flatMap((product, index): [Product, Product | undefined][] =>
    index % 2 === 0 ? [[product, products[index + 1]]] : []
  );
}

export function ProductGrid({ products, testID }: ProductListProps) {
  const theme = useTheme();
  return (
    <View testID={testID} style={{ paddingHorizontal: theme.size.screenX, gap: theme.space[5] }}>
      {pairsOf(products).map(([first, second]) => (
        <View key={first.id} style={{ flexDirection: "row", gap: theme.space[3] }}>
          <ProductTile product={first} variant="grid" />
          {second ? <ProductTile product={second} variant="grid" /> : <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

export function ProductCarouselSkeleton() {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{ flexDirection: "row", gap: theme.space[3], paddingHorizontal: theme.size.screenX, overflow: "hidden" }}
    >
      {SKELETON_CARDS.map((slot) => (
        <ImagePlaceholder key={slot} width={CAROUSEL_CARD} height={CAROUSEL_CARD} />
      ))}
    </View>
  );
}

export function ProductGridSkeleton() {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={{ flexDirection: "row", gap: theme.space[3], paddingHorizontal: theme.size.screenX }}
    >
      <ImagePlaceholder aspectRatio={1} style={{ flex: 1 }} />
      <ImagePlaceholder aspectRatio={1} style={{ flex: 1 }} />
    </View>
  );
}

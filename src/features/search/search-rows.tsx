import ArrowUpLeft from "lucide-react-native/icons/arrow-up-left";
import Clock from "lucide-react-native/icons/clock";
import LayoutGrid from "lucide-react-native/icons/layout-grid";
import { Pressable, View, type ViewStyle } from "react-native";

import { Icon } from "@/components/icon";
import { ProductImage } from "@/components/product-image";
import { Text } from "@/components/text";
import type { CategoryMatch } from "@/domain/taxonomy";
import type { Product } from "@/domain/types";
import { money, pluralize } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

const ROW_MIN_HEIGHT = 60;

function useRowStyle() {
  const theme = useTheme();
  return (pressed: boolean): ViewStyle => ({
    minHeight: ROW_MIN_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    gap: theme.space[3.5],
    paddingVertical: theme.space[2],
    paddingHorizontal: theme.size.screenX,
    backgroundColor: pressed ? theme.c.wash : "transparent",
  });
}

export function SuggestionLabel({ title, first = false }: { title: string; first?: boolean }) {
  const theme = useTheme();
  return (
    <Text
      variant="overline"
      color="subtle"
      accessibilityRole="header"
      style={{
        paddingHorizontal: theme.size.screenX,
        paddingTop: first ? theme.space[4] : theme.space[5],
        paddingBottom: theme.space[1.5],
      }}
    >
      {title}
    </Text>
  );
}

const categoryDetail = (match: CategoryMatch) => `${match.context} · ${pluralize(match.count, "product")}`;

export function CategoryRow({ match, onPress }: { match: CategoryMatch; onPress: () => void }) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  const detail = categoryDetail(match);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${match.name}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => [rowStyle(pressed), { borderBottomWidth: 1, borderBottomColor: theme.c.line1 }]}
    >
      <View
        style={{
          width: theme.size.thumbXs,
          height: theme.size.thumbXs,
          borderRadius: theme.radius.button,
          backgroundColor: theme.c.wash,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Icon icon={LayoutGrid} size={20} color="muted" />
      </View>
      <View style={{ flex: 1, gap: theme.space[0.5] }}>
        <Text font="medium" style={{ fontSize: 15, lineHeight: 20 }}>
          {match.name}
        </Text>
        <Text variant="footnote" color="muted">
          {detail}
        </Text>
      </View>
      <Icon icon={ArrowUpLeft} size={18} color="faint" />
    </Pressable>
  );
}

const productDetail = (product: Pick<Product, "brand" | "price">) => `${product.brand} · ${money(product.price)}`;

export function ProductRow({ product, onPress }: { product: Product; onPress: () => void }) {
  const theme = useTheme();
  const rowStyle = useRowStyle();
  const detail = productDetail(product);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${detail}`}
      onPress={onPress}
      style={({ pressed }) => rowStyle(pressed)}
    >
      <ProductImage imageUrl={product.imageUrl} size={theme.size.thumbXs} />
      <View style={{ flex: 1, gap: theme.space[0.5] }}>
        <Text numberOfLines={1} style={{ fontSize: 14.5, lineHeight: 19 }}>
          {product.name}
        </Text>
        <Text variant="footnote" color="muted">
          {detail}
        </Text>
      </View>
    </Pressable>
  );
}

export function RecentRow({ query, onPress }: { query: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={query}
      accessibilityHint="Shows the results for this search"
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: theme.size.control,
        flexDirection: "row",
        alignItems: "center",
        gap: theme.space[3.5],
        paddingHorizontal: theme.size.screenX,
        backgroundColor: pressed ? theme.c.wash : "transparent",
      })}
    >
      <Icon icon={Clock} size={18} color="muted" />
      <Text numberOfLines={1} style={{ flex: 1, lineHeight: 20 }}>
        {query}
      </Text>
    </Pressable>
  );
}

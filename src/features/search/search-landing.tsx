import { ScrollView, View } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { SectionHeader } from "@/components/section-header";
import { usePopularProducts } from "@/data/queries/catalog";
import type { Product } from "@/domain/types";
import { useRecent } from "@/store/recent";
import { useTheme } from "@/theme/use-theme";

import { ProductRow, RecentRow } from "./search-rows";

type SearchLandingProps = {
  onSearch: (query: string) => void;
  onOpenProduct: (product: Product) => void;
  bottomInset: number;
};

export function SearchLanding({ onSearch, onOpenProduct, bottomInset }: SearchLandingProps) {
  const theme = useTheme();
  const searches = useRecent((state) => state.searches);
  const clearSearches = useRecent((state) => state.clearSearches);
  const popular = usePopularProducts();
  const headerStyle = { paddingHorizontal: theme.size.screenX };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingTop: theme.space[2], paddingBottom: theme.space[8] + bottomInset }}
    >
      {searches.length > 0 ? (
        <View style={{ marginBottom: theme.space[3] }}>
          <SectionHeader
            variant="overline"
            title="Recent"
            actionLabel="Clear"
            actionAccessibilityLabel="Clear recent searches"
            onAction={clearSearches}
            style={headerStyle}
          />
          {searches.map((query) => (
            <RecentRow key={query} query={query} onPress={() => onSearch(query)} />
          ))}
        </View>
      ) : null}
      <SectionHeader variant="overline" title="Popular" style={headerStyle} />
      {popular.data ? (
        popular.data.map((product) => (
          <ProductRow key={product.id} product={product} onPress={() => onOpenProduct(product)} />
        ))
      ) : popular.isError ? (
        <ErrorState message={popular.error.message} retrying={popular.isRefetching} onRetry={() => popular.refetch()} />
      ) : (
        <LoadingState label="Loading popular products" />
      )}
    </ScrollView>
  );
}

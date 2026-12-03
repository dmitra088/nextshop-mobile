import { ScrollView, View } from "react-native";

import { Button } from "@/components/button";
import { useCategorySuggestions, useProductSuggestions } from "@/data/queries/catalog";
import type { Product } from "@/domain/types";
import { useTheme } from "@/theme/use-theme";

import { CategoryRow, ProductRow, SuggestionLabel } from "./search-rows";

const seeAllLabel = (term: string) => `See all results for “${term}”`;

type SearchSuggestionsProps = {
  query: string;
  term: string;
  onSeeAll: () => void;
  onOpenCategory: (slugs: readonly string[]) => void;
  onOpenProduct: (product: Product) => void;
  bottomInset: number;
};

export function SearchSuggestions({
  query,
  term,
  onSeeAll,
  onOpenCategory,
  onOpenProduct,
  bottomInset,
}: SearchSuggestionsProps) {
  const theme = useTheme();
  const categories = useCategorySuggestions(query).data ?? [];
  const suggestions = useProductSuggestions(query);
  const products = query ? (suggestions.data ?? []) : [];

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: theme.space[8] + bottomInset }}
    >
      {categories.length > 0 ? (
        <View>
          <SuggestionLabel title="Categories" first />
          {categories.map((match) => (
            <CategoryRow key={match.slugs.join("/")} match={match} onPress={() => onOpenCategory(match.slugs)} />
          ))}
        </View>
      ) : null}
      {products.length > 0 ? (
        <View>
          <SuggestionLabel title="Products" first={categories.length === 0} />
          {products.map((product) => (
            <ProductRow key={product.id} product={product} onPress={() => onOpenProduct(product)} />
          ))}
        </View>
      ) : null}
      <View style={{ paddingHorizontal: theme.size.screenX, paddingTop: theme.space[4] }}>
        <Button label={seeAllLabel(term)} variant="secondary" onPress={onSeeAll} />
      </View>
    </ScrollView>
  );
}

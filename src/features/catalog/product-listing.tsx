import { Stack } from "expo-router";
import { useState, type ReactElement } from "react";
import { View } from "react-native";

import { Button } from "@/components/button";
import { LargeTitle } from "@/components/large-title";
import { OptionSheet } from "@/components/option-sheet";
import { Screen } from "@/components/screen";
import { useProducts } from "@/data/queries/catalog";
import {
  activeFilterCount,
  emptyFilters,
  filtersToQuery,
  sameFilters,
  SORT_OPTIONS,
  type CatalogFilters,
} from "@/domain/catalog-query";
import type { ProductQuery, SortKey, TaxonomyNode } from "@/domain/types";
import { useOpenRoute } from "@/hooks/use-open-route";
import { pluralize } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { FilterSheet, type TypeOption } from "./filter-sheet";
import { ListingHeaderActions } from "./header-actions";
import { ListingToolbar } from "./listing-toolbar";
import { NoResults } from "./no-results";
import { ProductGrid } from "./product-grid";
import type { ListingState } from "./route-params";

const NO_MATCH_TITLE = "No products match these filters.";

const NO_MATCH_BODY =
  "Loosen the price range or clear a facet. Browsing is always available: every department is one click away.";

type OpenSheet = "filter" | "sort";

type ProductListingProps = {
  testID: string;
  title: string;
  scope: ProductQuery;
  sort: SortKey;
  filters: CatalogFilters;
  onChange: (next: ListingState) => void;
  chips?: ReactElement;
  typeFacet?: readonly TaxonomyNode[];
  dealsFacet?: boolean;
};

export function ProductListing({
  testID,
  title,
  scope,
  sort,
  filters,
  onChange,
  chips,
  typeFacet = [],
  dealsFacet = true,
}: ProductListingProps) {
  const theme = useTheme();
  const openRoute = useOpenRoute();
  const listing = useProducts({ ...filtersToQuery(filters), ...scope, sort });
  const [sheet, setSheet] = useState<OpenSheet>();
  const [filterSession, setFilterSession] = useState(0);
  const total = listing.data?.total;
  const active = activeFilterCount(filters);
  const typeCounts = listing.data?.typeCounts ?? {};
  const typeOptions: TypeOption[] = typeFacet.map((type) => ({
    value: type.slug,
    label: type.name,
    count: typeCounts[type.slug] ?? 0,
  }));

  const openFilters = () => {
    setFilterSession((session) => session + 1);
    setSheet("filter");
  };

  const closeSheet = () => setSheet(undefined);

  const header = (
    <View style={{ paddingBottom: theme.space[4] }}>
      <LargeTitle inline title={title} subtitle={total === undefined ? undefined : pluralize(total, "product")} />
      {chips}
      <ListingToolbar sort={sort} activeFilters={active} onFilter={openFilters} onSort={() => setSheet("sort")} />
    </View>
  );

  const empty = (
    <NoResults
      title={NO_MATCH_TITLE}
      body={NO_MATCH_BODY}
      actions={
        <>
          {active > 0 ? (
            <Button
              label="Clear all filters"
              variant="secondary"
              onPress={() => onChange({ sort, filters: emptyFilters() })}
            />
          ) : null}
          <Button label="Browse departments" variant="secondary" onPress={() => openRoute("/browse")} />
        </>
      }
    />
  );

  return (
    <Screen edges={[]} testID={testID}>
      <Stack.Screen options={{ title, headerTitle: "", headerRight: () => <ListingHeaderActions /> }} />
      <ProductGrid listing={listing} header={header} empty={empty} testID="product-grid" />
      <FilterSheet
        key={filterSession}
        visible={sheet === "filter"}
        filters={filters}
        types={typeOptions}
        showDeals={dealsFacet}
        onApply={(next) => {
          if (!sameFilters(next, filters)) onChange({ sort, filters: next });
        }}
        onClose={closeSheet}
      />
      <OptionSheet
        visible={sheet === "sort"}
        title="Sort by"
        options={SORT_OPTIONS}
        value={sort}
        onSelect={(next) => {
          if (next !== sort) onChange({ sort: next, filters });
        }}
        onClose={closeSheet}
        testID="sort-sheet"
      />
    </Screen>
  );
}

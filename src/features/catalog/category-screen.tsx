import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import type { ReactNode } from "react";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { useDepartments } from "@/data/queries/catalog";
import { decodeFilters, parseSort, type CatalogFilters } from "@/domain/catalog-query";
import { resolveTrail, type ResolvedTrail } from "@/domain/taxonomy";
import type { Department, SortKey } from "@/domain/types";

import { categoryChips, type CategoryChip } from "./category-chips";
import { ChipRow } from "./chip-row";
import { ListingHeaderActions } from "./header-actions";
import { ProductListing } from "./product-listing";
import { listingParams, toSlugs, type ListingState } from "./route-params";
import { NotFoundState, StateScroll } from "./screen-state";

const SCREEN_ID = "screen-C2";

type CategoryParams = { slug: string[]; sort?: string; filters?: string };

export function CategoryScreen() {
  const params = useLocalSearchParams<CategoryParams>();
  const slugs = toSlugs(params.slug);
  const departments = useDepartments();
  const data = departments.data;

  if (!data) {
    return (
      <CategoryFrame>
        {departments.isError ? (
          <ErrorState
            message={departments.error.message}
            retrying={departments.isRefetching}
            onRetry={() => departments.refetch()}
          />
        ) : (
          <LoadingState />
        )}
      </CategoryFrame>
    );
  }

  const resolved = resolveTrail(data, slugs);
  if (!resolved) {
    return (
      <CategoryFrame>
        <NotFoundState />
      </CategoryFrame>
    );
  }

  return (
    <CategoryListing
      departments={data}
      resolved={resolved}
      slugs={slugs}
      sort={parseSort(params.sort)}
      filters={decodeFilters(params.filters)}
    />
  );
}

function CategoryFrame({ children }: { children: ReactNode }) {
  return (
    <Screen edges={[]} testID={SCREEN_ID}>
      <Stack.Screen options={{ title: "", headerRight: () => <ListingHeaderActions /> }} />
      <StateScroll>{children}</StateScroll>
    </Screen>
  );
}

type CategoryListingProps = {
  departments: readonly Department[];
  resolved: ResolvedTrail;
  slugs: string[];
  sort: SortKey;
  filters: CatalogFilters;
};

function CategoryListing({ departments, resolved, slugs, sort, filters }: CategoryListingProps) {
  const router = useRouter();
  const typeFacet = resolved.category && !resolved.subcategory ? resolved.category.subcategories : [];

  const change = (next: ListingState) => router.setParams<"/browse/[...slug]">(listingParams(next));

  const select = (slug: string[]) =>
    router.setParams<"/browse/[...slug]">({ slug, ...listingParams({ sort, filters: { ...filters, types: [] } }) });

  const move = (chip: CategoryChip) => {
    if (chip.move === "open") router.push({ pathname: "/browse/[...slug]", params: { slug: chip.slugs } });
    else if (chip.move === "select") select(chip.slugs);
  };

  const chips = categoryChips(departments, slugs).map((chip) => ({
    key: chip.slugs.join("/"),
    label: chip.label,
    selected: chip.selected,
    onPress: () => move(chip),
  }));

  return (
    <ProductListing
      testID={SCREEN_ID}
      title={resolved.node.name}
      scope={{ path: slugs }}
      sort={sort}
      filters={filters}
      onChange={change}
      chips={<ChipRow chips={chips} />}
      typeFacet={typeFacet}
    />
  );
}

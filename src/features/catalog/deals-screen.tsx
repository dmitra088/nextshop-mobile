import { useLocalSearchParams, useRouter } from "expo-router";

import { decodeFilters, parseSort } from "@/domain/catalog-query";

import { ProductListing } from "./product-listing";
import { listingParams, type ListingState } from "./route-params";

const DEALS_TITLE = "Today's deals";

const DEALS_SCOPE = { deals: true };

type DealsParams = { sort?: string; filters?: string };

export function DealsScreen() {
  const params = useLocalSearchParams<DealsParams>();
  const router = useRouter();
  const filters = { ...decodeFilters(params.filters), deals: false };

  const change = (next: ListingState) => router.push({ pathname: "/browse/deals", params: listingParams(next) });

  return (
    <ProductListing
      testID="screen-C2-deals"
      title={DEALS_TITLE}
      scope={DEALS_SCOPE}
      sort={parseSort(params.sort)}
      filters={filters}
      onChange={change}
      dealsFacet={false}
    />
  );
}

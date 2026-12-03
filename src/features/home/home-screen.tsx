import { useRouter, useScrollToTop } from "expo-router";
import { useRef, useState } from "react";
import { RefreshControl, ScrollView, View, type ScrollViewInstance } from "react-native";

import { Screen } from "@/components/screen";
import { SearchField } from "@/components/search-field";
import { Wordmark } from "@/components/wordmark";
import { useDeals, useDepartments, usePopularProducts, useProductsByIds } from "@/data/queries/catalog";
import { featuredDepartments } from "@/domain/taxonomy";
import type { Product } from "@/domain/types";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useRecent } from "@/store/recent";
import { useTheme } from "@/theme/use-theme";

import { DepartmentTiles, DepartmentTilesSkeleton } from "./department-tiles";
import { HeroCard } from "./hero-card";
import { HomeSection, type SectionQuery } from "./home-section";
import { ProductCarousel, ProductCarouselSkeleton, ProductGrid, ProductGridSkeleton } from "./product-rails";

const FEATURED_DEPARTMENT_COUNT = 6;
const HEADER_ROW_HEIGHT = 48;

function useRecentlyViewed(viewedIds: readonly string[]): SectionQuery<Product[]> {
  const viewed = useProductsByIds(viewedIds);
  const byId = new Map((viewed.data ?? []).map((product) => [product.id, product]));
  return {
    data: viewed.data === undefined ? undefined : viewedIds.flatMap((id) => byId.get(id) ?? []),
    isError: viewed.isError,
    error: viewed.error,
    isRefetching: viewed.isRefetching,
    refetch: viewed.refetch,
  };
}

const isEmptyList = (products: readonly Product[] | undefined) => products !== undefined && products.length === 0;

export function HomeScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);

  const departments = useDepartments();
  const deals = useDeals();
  const popular = usePopularProducts();
  const viewedIds = useRecent((state) => state.viewed);
  const recent = useRecentlyViewed(viewedIds);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([departments.refetch(), deals.refetch(), popular.refetch(), recent.refetch()]);
    setRefreshing(false);
  };

  return (
    <Screen testID="screen-B1">
      <View style={{ minHeight: HEADER_ROW_HEIGHT, justifyContent: "center", paddingHorizontal: theme.size.screenX }}>
        <Wordmark size={21} />
      </View>
      <View
        style={{ paddingTop: theme.space[1], paddingHorizontal: theme.size.screenX, paddingBottom: theme.space[3] }}
      >
        <SearchField mode="pressable" onPress={() => router.push("/search")} />
      </View>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: theme.space[6] }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={theme.c.muted}
            colors={[theme.c.ink]}
            progressBackgroundColor={theme.c.card}
          />
        }
      >
        <HeroCard onShopDeals={() => openRoute("/browse/deals")} />
        <HomeSection
          title="Shop by department"
          action={{ label: "See all", accessibilityLabel: "See all departments", onPress: () => openRoute("/browse") }}
          query={departments}
          placeholder={<DepartmentTilesSkeleton />}
          testID="home-departments"
        >
          {(data) => (
            <DepartmentTiles
              departments={featuredDepartments(data).slice(0, FEATURED_DEPARTMENT_COUNT)}
              onSelect={(slug) => openRoute(`/browse?dept=${slug}`)}
            />
          )}
        </HomeSection>
        {isEmptyList(deals.data) ? null : (
          <HomeSection
            title="Today's deals"
            action={{
              label: "See all",
              accessibilityLabel: "See all deals",
              onPress: () => openRoute("/browse/deals"),
            }}
            query={deals}
            placeholder={<ProductCarouselSkeleton />}
            testID="home-deals"
          >
            {(products) => <ProductCarousel products={products} />}
          </HomeSection>
        )}
        {isEmptyList(popular.data) ? null : (
          <HomeSection
            title="Popular right now"
            query={popular}
            placeholder={<ProductGridSkeleton />}
            testID="home-popular"
          >
            {(products) => <ProductGrid products={products} />}
          </HomeSection>
        )}
        {viewedIds.length === 0 || isEmptyList(recent.data) ? null : (
          <HomeSection
            title="Recently viewed"
            query={recent}
            placeholder={<ProductCarouselSkeleton />}
            testID="home-recent"
          >
            {(products) => <ProductCarousel products={products} />}
          </HomeSection>
        )}
      </ScrollView>
    </Screen>
  );
}

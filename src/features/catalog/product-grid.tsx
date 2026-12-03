import type { ReactElement } from "react";
import { ActivityIndicator, FlatList, useWindowDimensions, View } from "react-native";

import { Button } from "@/components/button";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import type { useProducts } from "@/data/queries/catalog";
import { useTheme } from "@/theme/use-theme";

import { ProductTile } from "./product-tile";

const COLUMN_GAP = 12;
const ROW_GAP = 20;

type ProductGridProps = {
  listing: ReturnType<typeof useProducts>;
  header?: ReactElement;
  empty: ReactElement;
  bottomInset?: number;
  testID?: string;
};

function GridRowGap() {
  return <View style={{ height: ROW_GAP }} />;
}

export function ProductGrid({ listing, header, empty, bottomInset = 0, testID }: ProductGridProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const columnWidth = (width - theme.size.screenX * 2 - COLUMN_GAP) / 2;
  const {
    data,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = listing;

  const loadMore = () => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) listing.fetchNextPage();
  };

  const emptyContent = isPending ? (
    <LoadingState label="Loading products" />
  ) : isError ? (
    <ErrorState message={error?.message} retrying={isRefetching} onRetry={() => refetch()} />
  ) : (
    empty
  );

  const footer = isFetchingNextPage ? (
    <ActivityIndicator
      color={theme.c.muted}
      accessibilityLabel="Loading more products"
      style={{ paddingTop: theme.space[5] }}
    />
  ) : isFetchNextPageError ? (
    <View style={{ paddingHorizontal: theme.size.screenX, paddingTop: theme.space[5] }}>
      <Button
        label="Try again"
        variant="secondary"
        accessibilityHint="Loads more products"
        onPress={() => listing.fetchNextPage()}
      />
    </View>
  ) : undefined;

  return (
    <FlatList
      testID={testID}
      data={data?.items ?? []}
      keyExtractor={(product) => product.id}
      numColumns={2}
      renderItem={({ item }) => <ProductTile product={item} style={{ maxWidth: columnWidth }} />}
      columnWrapperStyle={{ gap: COLUMN_GAP, paddingHorizontal: theme.size.screenX }}
      ItemSeparatorComponent={GridRowGap}
      ListHeaderComponent={header}
      ListEmptyComponent={emptyContent}
      ListFooterComponent={footer}
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: theme.space[8] + bottomInset }}
    />
  );
}

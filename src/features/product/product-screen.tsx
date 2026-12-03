import { Stack, useLocalSearchParams } from "expo-router";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { useProduct } from "@/data/queries/catalog";
import { NotFoundState, StateScroll } from "@/features/catalog/screen-state";
import { firstParam } from "@/lib/params";

import { ProductDetails } from "./product-details";
import { ProductHeaderActions } from "./product-header-actions";
import { parseSection } from "./product-sections";

type ProductParams = { id: string; section?: string };

export function ProductScreen() {
  const params = useLocalSearchParams<ProductParams>();
  const id = firstParam(params.id) ?? "";
  const product = useProduct(id);
  const data = product.data;

  if (data) {
    return <ProductDetails key={data.id} product={data} initialSection={parseSection(firstParam(params.section))} />;
  }

  return (
    <Screen edges={[]} testID="screen-C3">
      <Stack.Screen options={{ title: "", headerRight: () => <ProductHeaderActions /> }} />
      <StateScroll>
        {product.isPending ? (
          <LoadingState label="Loading product" />
        ) : product.isError ? (
          <ErrorState
            message={product.error.message}
            retrying={product.isRefetching}
            onRetry={() => product.refetch()}
          />
        ) : (
          <NotFoundState />
        )}
      </StateScroll>
    </Screen>
  );
}

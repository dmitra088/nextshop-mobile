import { useRouter } from "expo-router";
import { FlatList } from "react-native";

import { Button } from "@/components/button";
import { CardGap } from "@/components/list-gaps";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { OrderCard } from "@/components/order-card";
import { Screen } from "@/components/screen";
import { SmallButton } from "@/components/small-button";
import { useOrders } from "@/data/queries/orders";
import type { Order } from "@/domain/types";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useTheme } from "@/theme/use-theme";

import { useBuyAgain } from "./use-buy-again";
import { productIdsOf, useProductLookup } from "./use-product-lookup";

export const NO_ORDERS = "No orders yet. Start with a department.";

type OrderActionsProps = {
  order: Order;
  onBuyAgain: () => void;
  onStartReturn: () => void;
  onOpen: () => void;
};

function OrderActions({ order, onBuyAgain, onStartReturn, onOpen }: OrderActionsProps) {
  if (order.status === "delivered") {
    return (
      <>
        <SmallButton
          label="Buy again"
          accessibilityLabel={`Buy again, order ${order.id}`}
          onPress={onBuyAgain}
          style={{ flex: 1 }}
        />
        <SmallButton
          label="Start a return"
          accessibilityLabel={`Start a return, order ${order.id}`}
          onPress={onStartReturn}
          style={{ flex: 1 }}
        />
      </>
    );
  }
  return (
    <>
      <SmallButton
        label="Track parcel"
        accessibilityLabel={`Track parcel, order ${order.id}`}
        onPress={onOpen}
        style={{ flex: 1 }}
      />
      <SmallButton
        label="View order"
        accessibilityLabel={`View order ${order.id}`}
        onPress={onOpen}
        style={{ flex: 1 }}
      />
    </>
  );
}

export function OrdersScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const orders = useOrders();
  const list = orders.data ?? [];
  const products = useProductLookup(productIdsOf(list.flatMap((order) => order.items)));
  const buyAgain = useBuyAgain(products);

  const openOrder = (id: string) => router.push({ pathname: "/account/orders/[id]", params: { id } });
  const startReturn = (id: string) => router.push({ pathname: "/account/returns/new", params: { order: id } });

  const placeholder = orders.isPending ? (
    <LoadingState label="Loading orders" />
  ) : orders.isError ? (
    <ErrorState message={orders.error.message} retrying={orders.isRefetching} onRetry={() => orders.refetch()} />
  ) : (
    <EmptyState
      message={NO_ORDERS}
      actions={<Button variant="secondary" label="Browse departments" onPress={() => openRoute("/browse")} />}
    />
  );

  return (
    <Screen edges={[]} testID="screen-E2">
      <FlatList
        data={list}
        keyExtractor={(order) => order.id}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
        ItemSeparatorComponent={CardGap}
        ListEmptyComponent={placeholder}
        renderItem={({ item: order }) => (
          <OrderCard
            order={order}
            imageUrl={order.items[0] ? products?.get(order.items[0].productId)?.imageUrl : undefined}
            onPress={() => openOrder(order.id)}
            actions={
              <OrderActions
                order={order}
                onBuyAgain={() => buyAgain(order)}
                onStartReturn={() => startReturn(order.id)}
                onOpen={() => openOrder(order.id)}
              />
            }
          />
        )}
      />
    </Screen>
  );
}

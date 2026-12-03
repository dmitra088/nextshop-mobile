import { useLocalSearchParams, useRouter } from "expo-router";
import { FlatList, View } from "react-native";

import { Banner } from "@/components/banner";
import { Button } from "@/components/button";
import { Divider } from "@/components/divider";
import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { ProductImage } from "@/components/product-image";
import { Screen } from "@/components/screen";
import { SmallButton } from "@/components/small-button";
import { Text } from "@/components/text";
import { useReturnableItems } from "@/data/queries/account";
import { useOrders } from "@/data/queries/orders";
import type { ReturnableItem } from "@/domain/orders";
import { productIdsOf, useProductLookup } from "@/features/orders/use-product-lookup";
import { fmtShort } from "@/lib/format";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { NOTHING_TO_RETURN, returnRequestedCopy, returnValue } from "./return-choices";

type ReturnableRowProps = { entry: ReturnableItem; imageUrl?: string; onReturn: () => void };

function ReturnableRow({ entry: { order, item }, imageUrl, onReturn }: ReturnableRowProps) {
  const theme = useTheme();
  const meta = `Order ${order.id} · delivered ${fmtShort(order.deliveryDate)}`;

  return (
    <View style={{ flexDirection: "row", gap: theme.space[4], paddingVertical: theme.space[4] }}>
      <ProductImage imageUrl={imageUrl} size={theme.size.thumbM} />
      <View style={{ flex: 1, minWidth: 0, gap: theme.space[2.5] }}>
        <View accessible accessibilityLabel={`${item.name}, ${meta}`} style={{ gap: theme.space[0.5] }}>
          <Text font="semibold" style={{ fontSize: 14, lineHeight: 20 }}>
            {item.name}
          </Text>
          <Text variant="label" color="muted" style={{ lineHeight: 18 }}>
            {meta}
          </Text>
        </View>
        <SmallButton
          label="Return this item"
          accessibilityLabel={`Return this item: ${item.name}`}
          onPress={onReturn}
          style={{ alignSelf: "flex-start" }}
        />
      </View>
    </View>
  );
}

export function ReturnsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ started?: string | string[] }>();
  const started = firstParam(params.started);
  const orders = useOrders();
  const returnable = useReturnableItems();
  const eligible = returnable.data ?? [];
  const products = useProductLookup(productIdsOf(eligible.map(({ item }) => item)));
  const startedOrder = started ? orders.data?.find((order) => order.id === started) : undefined;

  const returnItem = ({ order, item }: ReturnableItem) =>
    router.push({ pathname: "/account/returns/new", params: { order: order.id, item: item.productId } });

  const header = (
    <View style={{ gap: 22 }}>
      {startedOrder ? <Banner tone="info">{returnRequestedCopy(startedOrder.id)}</Banner> : null}
      <View style={{ gap: theme.space[3] }}>
        <Text variant="headline" accessibilityRole="header">
          Eligible for return
        </Text>
        {eligible.length > 0 ? <Divider /> : null}
      </View>
    </View>
  );

  const placeholder = returnable.isPending ? (
    <LoadingState label="Loading returns" />
  ) : returnable.isError ? (
    <ErrorState
      message={returnable.error?.message}
      retrying={returnable.isRefetching}
      onRetry={() => returnable.refetch()}
    />
  ) : (
    <Text variant="callout" color="muted" style={{ lineHeight: 22 }}>
      {NOTHING_TO_RETURN}
    </Text>
  );

  const footer = (
    <View style={{ gap: theme.space[6] }}>
      <Divider />
      <Button label="Start a return" onPress={() => router.push("/account/returns/new")} />
    </View>
  );

  return (
    <Screen edges={[]} testID="screen-returns">
      <FlatList
        data={eligible}
        keyExtractor={(entry, index) => `${index}-${returnValue(entry.order.id, entry.item.productId)}`}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[4],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
        ListHeaderComponent={header}
        ItemSeparatorComponent={Divider}
        ListEmptyComponent={placeholder}
        ListFooterComponent={eligible.length > 0 ? footer : undefined}
        renderItem={({ item: entry }) => (
          <ReturnableRow
            entry={entry}
            imageUrl={products?.get(entry.item.productId)?.imageUrl}
            onReturn={() => returnItem(entry)}
          />
        )}
      />
    </Screen>
  );
}

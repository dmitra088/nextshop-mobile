import { usePreventRemove, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { FlatList, View } from "react-native";

import { FactRows, type FactRow } from "@/components/fact-rows";
import { RowGap } from "@/components/list-gaps";
import { OrderItemRow } from "@/components/order-item-row";
import { Text } from "@/components/text";
import { Totals } from "@/components/totals";
import { usePlaceOrder } from "@/data/queries/orders";
import { lineKey, type PricedCart } from "@/domain/cart";
import { deliveryDateFor, paymentSummary } from "@/domain/checkout";
import { itemMeta } from "@/domain/orders";
import type { Address, Payment } from "@/domain/types";
import { fmtWeekday, isoDate, localToday, money, shortName } from "@/lib/format";
import { useTheme } from "@/theme/use-theme";

import { CheckoutBottomBar } from "./checkout-bottom-bar";
import { orderItems } from "./checkout-lines";
import { shipToLine } from "./ship-to-card";

export type ReviewOrder = { cart: PricedCart; address: Address; payment: Payment };

const arrivalDate = () => fmtWeekday(deliveryDateFor(isoDate(localToday())));

type ReviewStepProps = {
  review: ReviewOrder;
  leaving: boolean;
  onPlaced: (orderId: string) => void;
};

export function ReviewStep({ review, leaving, onPlaced }: ReviewStepProps) {
  const theme = useTheme();
  const router = useRouter();
  const placeOrder = usePlaceOrder();
  const placing = useRef(false);
  const [arrival] = useState(arrivalDate);
  const [error, setError] = useState<string>();
  const { cart, address, payment } = review;

  usePreventRemove(placeOrder.isPending);

  const place = () => {
    if (placing.current) return;
    placing.current = true;
    setError(undefined);
    placeOrder.mutate(
      { items: orderItems(cart), address, payment },
      {
        onSuccess: (order) => onPlaced(order.id),
        onError: (caught) => {
          placing.current = false;
          setError(caught.message);
        },
      }
    );
  };

  const facts: FactRow[] = [
    { label: "Ship to", value: shipToLine(address), onChange: () => router.dismissTo("/checkout/shipping") },
    { label: "Payment", value: paymentSummary(payment), onChange: () => router.dismissTo("/checkout/payment") },
    { label: "Delivery", value: `Free · arrives by ${arrival}` },
  ];

  return (
    <>
      <FlatList
        data={cart.lines}
        keyExtractor={lineKey}
        renderItem={({ item }) => (
          <OrderItemRow
            name={shortName(item.product.name)}
            meta={itemMeta(item)}
            total={item.lineTotal}
            imageUrl={item.product.imageUrl}
            thumb={52}
          />
        )}
        ItemSeparatorComponent={RowGap}
        ListHeaderComponent={
          <View style={{ gap: theme.space[3.5], marginBottom: theme.space[2.5] }}>
            <Text variant="title" accessibilityRole="header">
              Review your order
            </Text>
            <FactRows rows={facts} />
            <Text variant="overline" color="subtle" accessibilityRole="header">
              {`Items · ${cart.count}`}
            </Text>
          </View>
        }
        ListFooterComponent={
          <View style={{ gap: theme.space[3.5], marginTop: theme.space[3.5] }}>
            <Totals subtotal={cart.subtotal} tax={cart.tax} total={cart.total} />
            <Text variant="label" color="muted" style={{ lineHeight: 18 }}>
              Anything you order can be returned free within 30 days.
            </Text>
          </View>
        }
        contentContainerStyle={{ padding: theme.size.screenX }}
      />
      <CheckoutBottomBar
        label={`Place order · ${money(cart.total)}`}
        loading={placeOrder.isPending || leaving}
        loadingLabel="Placing order…"
        error={error}
        onPress={place}
      />
    </>
  );
}

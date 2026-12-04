import { useRouter, useScrollToTop } from "expo-router";
import { useRef, useState } from "react";
import { FlatList } from "react-native";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LargeTitle } from "@/components/large-title";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { Totals } from "@/components/totals";
import { useProductsByIds } from "@/data/queries/catalog";
import { CART_EMPTY, lineKey, priceCart, type PricedLine } from "@/domain/cart";
import type { CartLine } from "@/domain/types";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useRequireAccount } from "@/hooks/use-require-account";
import { useToastOffset } from "@/hooks/use-toast-offset";
import { pluralize } from "@/lib/format";
import { selectCartCount, useCart } from "@/store/cart";
import { useSaved } from "@/store/saved";
import { selectIsSignedIn, useSession } from "@/store/session";
import { useToast } from "@/store/toast";
import { useTheme } from "@/theme/use-theme";

import { BlockedCartLine, CartLineRow, UnavailableCartLine } from "./cart-line-row";
import { CheckoutFooter } from "./checkout-footer";

const MOVED_TO_SAVED = "Moved to Saved";

const uniqueIds = (lines: readonly CartLine[]) => [...new Set(lines.map((line) => line.productId))];

export function CartScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const requireAccount = useRequireAccount();
  const lines = useCart((state) => state.lines);
  const units = useCart(selectCartCount);
  const setQty = useCart((state) => state.setQty);
  const removeLine = useCart((state) => state.remove);
  const save = useSaved((state) => state.save);
  const showToast = useToast((state) => state.show);
  const isSignedIn = useSession(selectIsSignedIn);
  const products = useProductsByIds(uniqueIds(lines));
  const listRef = useRef<FlatList<CartLine>>(null);
  useScrollToTop(listRef);
  const [footerHeight, setFooterHeight] = useState(0);

  const loaded = products.data !== undefined;
  const settled = loaded && !products.isPlaceholderData;
  const cart = priceCart(lines, new Map((products.data ?? []).map((product) => [product.id, product])));
  const pricedByKey = new Map(cart.lines.map((line) => [lineKey(line), line]));
  const blockedByKey = new Map(cart.blocked.map((line) => [lineKey(line), line]));
  const blocked = cart.blocked.length > 0 || (settled && cart.missing.length > 0);
  const showFooter = loaded && lines.length > 0;
  useToastOffset(showFooter ? footerHeight : 0);

  const openProduct = (id: string) => router.push({ pathname: "/products/[id]", params: { id } });

  const saveForLater = (line: PricedLine) => {
    save(line.productId);
    removeLine(line.productId, line.colour);
    showToast({ text: MOVED_TO_SAVED, actionLabel: "View saved", href: "/saved" });
  };

  const empty =
    lines.length === 0 ? (
      <EmptyState
        message={CART_EMPTY}
        actions={
          <>
            <Button label="Browse departments" onPress={() => openRoute("/browse")} />
            <Button variant="secondary" label="View saved items" onPress={() => openRoute("/saved")} />
          </>
        }
      />
    ) : products.isError ? (
      <ErrorState
        message={products.error.message}
        retrying={products.isRefetching}
        onRetry={() => products.refetch()}
      />
    ) : (
      <LoadingState />
    );

  return (
    <Screen testID="screen-B4">
      <LargeTitle title="Cart" subtitle={units > 0 ? pluralize(units, "item") : undefined} />
      <FlatList
        ref={listRef}
        data={loaded ? lines : []}
        extraData={products.data}
        keyExtractor={lineKey}
        renderItem={({ item }) => {
          const line = pricedByKey.get(lineKey(item));
          if (line) {
            return (
              <CartLineRow
                line={line}
                onOpen={() => openProduct(line.productId)}
                onQtyChange={(qty) => setQty(line.productId, line.colour, qty)}
                onRemove={() => removeLine(line.productId, line.colour)}
                onSaveForLater={() => saveForLater(line)}
              />
            );
          }
          const unorderable = blockedByKey.get(lineKey(item));
          if (unorderable) {
            return (
              <BlockedCartLine
                line={unorderable}
                onOpen={() => openProduct(unorderable.productId)}
                onRemove={() => removeLine(unorderable.productId, unorderable.colour)}
              />
            );
          }
          return settled ? (
            <UnavailableCartLine colour={item.colour} onRemove={() => removeLine(item.productId, item.colour)} />
          ) : null;
        }}
        ListEmptyComponent={empty}
        ListFooterComponent={
          showFooter && cart.lines.length > 0 ? (
            <Totals
              subtotal={cart.subtotal}
              tax={cart.tax}
              total={cart.total}
              style={{ paddingVertical: theme.space[4], paddingHorizontal: theme.size.screenX }}
            />
          ) : undefined
        }
        contentContainerStyle={{ flexGrow: 1 }}
      />
      {showFooter ? (
        <CheckoutFooter
          signedIn={isSignedIn}
          blocked={blocked}
          disabled={cart.lines.length === 0}
          onCheckout={() => requireAccount("/checkout/shipping")}
          onHeight={setFooterHeight}
        />
      ) : null}
    </Screen>
  );
}

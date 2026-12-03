import { useRouter, useScrollToTop } from "expo-router";
import { useRef } from "react";
import { FlatList } from "react-native";

import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ErrorState } from "@/components/error-state";
import { LargeTitle } from "@/components/large-title";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { useProductsByIds } from "@/data/queries/catalog";
import type { SavedItem } from "@/domain/types";
import { useAddToCart } from "@/hooks/use-add-to-cart";
import { useOpenRoute } from "@/hooks/use-open-route";
import { useRequireAccount } from "@/hooks/use-require-account";
import { useToggleSaved } from "@/hooks/use-toggle-saved";
import { pluralize } from "@/lib/format";
import { useSaved } from "@/store/saved";
import { selectIsSignedIn, useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

import { SavedRow, UnavailableSavedRow } from "./saved-row";
import { SignInBanner } from "./sign-in-banner";

const SAVED_EMPTY = "Nothing saved yet. Tap the heart on any product to keep it here.";

const itemKey = (item: SavedItem) => item.productId;

export function SavedScreen() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const requireAccount = useRequireAccount();
  const addToCart = useAddToCart();
  const { toggle } = useToggleSaved();
  const items = useSaved((state) => state.items);
  const removeSaved = useSaved((state) => state.remove);
  const isSignedIn = useSession(selectIsSignedIn);
  const products = useProductsByIds(items.map(itemKey));
  const listRef = useRef<FlatList<SavedItem>>(null);
  useScrollToTop(listRef);

  const byId = new Map((products.data ?? []).map((product) => [product.id, product]));
  const loaded = products.data !== undefined;
  const settled = loaded && !products.isPlaceholderData;

  const empty =
    items.length === 0 ? (
      <EmptyState
        message={SAVED_EMPTY}
        actions={<Button variant="secondary" label="Browse departments" onPress={() => openRoute("/browse")} />}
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
    <Screen testID="screen-B3">
      <LargeTitle title="Saved" subtitle={items.length > 0 ? pluralize(items.length, "item") : undefined} />
      <FlatList
        ref={listRef}
        data={loaded ? items : []}
        extraData={products.data}
        keyExtractor={itemKey}
        renderItem={({ item }) => {
          const product = byId.get(item.productId);
          if (product) {
            return (
              <SavedRow
                product={product}
                onOpen={() => router.push({ pathname: "/products/[id]", params: { id: product.id } })}
                onAddToCart={() => addToCart(product)}
                onRemove={() => toggle(product)}
              />
            );
          }
          return settled ? <UnavailableSavedRow onRemove={() => removeSaved(item.productId)} /> : null;
        }}
        ListHeaderComponent={isSignedIn ? undefined : <SignInBanner onSignIn={() => requireAccount("/saved")} />}
        ListEmptyComponent={empty}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: theme.space[6] }}
      />
    </Screen>
  );
}

import { useProductsByIds } from "@/data/queries/catalog";
import { canCheckout, priceCart, type PricedCart } from "@/domain/cart";
import { useCart } from "@/store/cart";

type PricedCartState =
  | { status: "ready"; cart: PricedCart }
  | { status: "empty" }
  | { status: "blocked" }
  | { status: "loading" }
  | { status: "error"; message: string; retrying: boolean; retry: () => void };

export type PricedCartFallback = Exclude<PricedCartState, { status: "ready" }>;

export function usePricedCart(): PricedCartState {
  const lines = useCart((state) => state.lines);
  const products = useProductsByIds(lines.map((line) => line.productId));

  if (lines.length === 0) return { status: "empty" };
  if (!products.data) {
    if (!products.isError) return { status: "loading" };
    return {
      status: "error",
      message: products.error.message,
      retrying: products.isRefetching,
      retry: () => {
        products.refetch();
      },
    };
  }
  if (products.isPlaceholderData) return { status: "loading" };
  const cart = priceCart(lines, new Map(products.data.map((product) => [product.id, product])));
  return canCheckout(cart) ? { status: "ready", cart } : { status: "blocked" };
}

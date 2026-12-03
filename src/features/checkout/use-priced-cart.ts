import { useProductsByIds } from "@/data/queries/catalog";
import { priceCart, type PricedCart } from "@/domain/cart";
import { useCart } from "@/store/cart";

type PricedCartState =
  | { status: "ready"; cart: PricedCart }
  | { status: "empty" }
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
  const cart = priceCart(lines, new Map(products.data.map((product) => [product.id, product])));
  return cart.lines.length > 0 ? { status: "ready", cart } : { status: "empty" };
}

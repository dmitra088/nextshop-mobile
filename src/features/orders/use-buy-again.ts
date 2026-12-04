import type { AddOutcome } from "@/domain/cart";
import { defaultColour, isBuyable } from "@/domain/product";
import type { Order, OrderItem, Product } from "@/domain/types";
import { CART_FULL, CART_LINE_LIMIT } from "@/hooks/use-add-to-cart";
import { shortName } from "@/lib/format";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";

import type { ProductLookup } from "./use-product-lookup";

const ITEMS_UNAVAILABLE = "These items are no longer available.";

type BuyAgainResult = { name: string; outcome: AddOutcome | "unavailable" };

export function buyAgainText(results: readonly BuyAgainResult[]) {
  const added = results.findLast((result) => result.outcome === "added");
  if (added) return `${shortName(added.name)} added to cart`;
  if (results.some((result) => result.outcome === "full")) return CART_FULL;
  if (results.some((result) => result.outcome === "limit")) return CART_LINE_LIMIT;
  return ITEMS_UNAVAILABLE;
}

export function reorderColour(item: Pick<OrderItem, "colour">, product: Pick<Product, "colours"> | undefined) {
  if (!product) return item.colour;
  return product.colours.find((colour) => colour.name === item.colour)?.name ?? defaultColour(product);
}

const canReorder = (product: Product | undefined) => product === undefined || isBuyable(product);

export function useBuyAgain(products: ProductLookup | undefined) {
  const add = useCart((state) => state.add);
  const show = useToast((state) => state.show);

  return (order: Pick<Order, "items">) => {
    const results = order.items.map((item): BuyAgainResult => {
      const product = products?.get(item.productId);
      return {
        name: item.name,
        outcome: canReorder(product) ? add(item.productId, reorderColour(item, product), item.qty) : "unavailable",
      };
    });
    show({ text: buyAgainText(results), actionLabel: "View cart", href: "/cart" });
  };
}

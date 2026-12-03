import type { AddOutcome } from "@/domain/cart";
import { defaultColour } from "@/domain/product";
import type { Order, OrderItem, Product } from "@/domain/types";
import { CART_FULL, CART_LINE_LIMIT } from "@/hooks/use-add-to-cart";
import { shortName } from "@/lib/format";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";

import type { ProductLookup } from "./use-product-lookup";

type BuyAgainResult = { name: string; outcome: AddOutcome };

export function buyAgainText(results: readonly BuyAgainResult[]) {
  const added = results.findLast((result) => result.outcome === "added");
  if (added) return `${shortName(added.name)} added to cart`;
  return results.some((result) => result.outcome === "full") ? CART_FULL : CART_LINE_LIMIT;
}

export function reorderColour(item: Pick<OrderItem, "colour">, product: Pick<Product, "colours"> | undefined) {
  if (!product) return item.colour;
  return product.colours.find((colour) => colour.name === item.colour)?.name ?? defaultColour(product);
}

export function useBuyAgain(products: ProductLookup | undefined) {
  const add = useCart((state) => state.add);
  const show = useToast((state) => state.show);

  return (order: Pick<Order, "items">) => {
    const results = order.items.map((item) => ({
      name: item.name,
      outcome: add(item.productId, reorderColour(item, products?.get(item.productId)), item.qty),
    }));
    show({ text: buyAgainText(results), actionLabel: "View cart", href: "/cart" });
  };
}

import { MAX_QTY, type AddOutcome } from "@/domain/cart";
import { availability, defaultColour, isBuyable, OUT_OF_STOCK, UNAVAILABLE_PRODUCT } from "@/domain/product";
import type { Product } from "@/domain/types";
import { shortName } from "@/lib/format";
import { useCart } from "@/store/cart";
import { useToast } from "@/store/toast";

type AddToCartOptions = { colour?: string; qty?: number };

export const CART_FULL = "Your cart is full. Remove something to make room for this.";

export const CART_LINE_LIMIT = `You already have the maximum of ${MAX_QTY} in your cart.`;

function addedText(outcome: AddOutcome, product: Pick<Product, "name">) {
  if (outcome === "full") return CART_FULL;
  if (outcome === "limit") return CART_LINE_LIMIT;
  return `${shortName(product.name)} added to cart`;
}

const refusedText = (product: Pick<Product, "status" | "stock">) =>
  availability(product).kind === "archived" ? UNAVAILABLE_PRODUCT : OUT_OF_STOCK;

export function useAddToCart() {
  const add = useCart((state) => state.add);
  const show = useToast((state) => state.show);
  return (product: Product, options: AddToCartOptions = {}) => {
    if (!isBuyable(product)) {
      show({ text: refusedText(product) });
      return;
    }
    const colour = product.colours.find((option) => option.name === options.colour)?.name ?? defaultColour(product);
    const outcome = add(product.id, colour, options.qty);
    show({ text: addedText(outcome, product), actionLabel: "View cart", href: "/cart" });
  };
}

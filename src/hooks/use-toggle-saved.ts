import type { Product } from "@/domain/types";
import { useSaved } from "@/store/saved";
import { useToast } from "@/store/toast";

export function useToggleSaved() {
  const items = useSaved((state) => state.items);
  const toggleSaved = useSaved((state) => state.toggle);
  const show = useToast((state) => state.show);
  const savedIds = new Set(items.map((item) => item.productId));
  return {
    isSaved: (productId: string) => savedIds.has(productId),
    toggle: (product: Pick<Product, "id">) => {
      if (toggleSaved(product.id) === "saved") show({ text: "Saved", actionLabel: "View saved", href: "/saved" });
      else show({ text: "Removed from Saved" });
    },
  };
}

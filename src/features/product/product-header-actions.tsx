import ShareIcon from "lucide-react-native/icons/share";
import { Platform, Share, View } from "react-native";

import { HeaderIconButton } from "@/components/header-icon-button";
import { webPage } from "@/data/config";
import type { Product } from "@/domain/types";
import { CartHeaderButton } from "@/features/catalog/header-actions";

const productUrl = (id: string) => webPage(`/products/${id}`);

function shareProduct(product: Pick<Product, "id" | "name">) {
  const url = productUrl(product.id);
  const content = Platform.OS === "ios" ? { title: product.name, url } : { title: product.name, message: url };
  return Share.share(content).catch(() => undefined);
}

export function ProductHeaderActions({ product }: { product?: Pick<Product, "id" | "name"> }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {product ? (
        <HeaderIconButton icon={ShareIcon} accessibilityLabel="Share" onPress={() => shareProduct(product)} />
      ) : null}
      <CartHeaderButton />
    </View>
  );
}

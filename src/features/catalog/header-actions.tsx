import Search from "lucide-react-native/icons/search";
import ShoppingBag from "lucide-react-native/icons/shopping-bag";
import { useRouter } from "expo-router";
import { View } from "react-native";

import { HeaderIconButton } from "@/components/header-icon-button";
import { useOpenRoute } from "@/hooks/use-open-route";
import { selectCartCount, useCart } from "@/store/cart";

export function CartHeaderButton() {
  const count = useCart(selectCartCount);
  const openRoute = useOpenRoute();
  return (
    <HeaderIconButton
      icon={ShoppingBag}
      accessibilityLabel="Cart"
      badge={count}
      onPress={() => openRoute("/cart")}
      testID="header-cart"
    />
  );
}

export function ListingHeaderActions() {
  const router = useRouter();
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      <HeaderIconButton
        icon={Search}
        accessibilityLabel="Search"
        onPress={() => router.push("/search")}
        testID="header-search"
      />
      <CartHeaderButton />
    </View>
  );
}

import { useRouter, useScrollToTop } from "expo-router";
import LogOut from "lucide-react-native/icons/log-out";
import MapPin from "lucide-react-native/icons/map-pin";
import Package from "lucide-react-native/icons/package";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import ShieldCheck from "lucide-react-native/icons/shield-check";
import { useRef } from "react";
import { ScrollView, View, type ScrollViewInstance } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LargeTitle } from "@/components/large-title";
import { ListRow } from "@/components/list-row";
import { LoadingState } from "@/components/loading-state";
import { OrderCard } from "@/components/order-card";
import { Screen } from "@/components/screen";
import { SectionHeader } from "@/components/section-header";
import { useReturnableItems } from "@/data/queries/account";
import { useOrders } from "@/data/queries/orders";
import { AppearanceRow } from "@/features/account/appearance-row";
import { AccountTiles } from "@/features/account/signed-in/account-tiles";
import { ProfileHeader } from "@/features/account/signed-in/profile-header";
import { useConfirmSignOut } from "@/features/account/signed-in/use-confirm-sign-out";
import { useShippedAddresses } from "@/features/addresses/use-shipped-addresses";
import { returnableUnits } from "@/features/returns/return-choices";
import { useOpenRoute } from "@/hooks/use-open-route";
import { pluralize } from "@/lib/format";
import { selectSavedCount, useSaved } from "@/store/saved";
import { useSession } from "@/store/session";
import { useTheme } from "@/theme/use-theme";

const countNote = (count: number | undefined, describe: (count: number) => string) =>
  count === undefined ? undefined : describe(count);

export function SignedInAccount() {
  const theme = useTheme();
  const router = useRouter();
  const openRoute = useOpenRoute();
  const scrollRef = useRef<ScrollViewInstance>(null);
  useScrollToTop(scrollRef);
  const user = useSession((state) => state.user);
  const savedCount = useSaved(selectSavedCount);
  const orders = useOrders();
  const returnable = useReturnableItems();
  const addresses = useShippedAddresses();
  const confirmSignOut = useConfirmSignOut();

  const orderCount = orders.data?.length;
  const eligibleCount = returnable.data ? returnableUnits(returnable.data) : undefined;
  const addressCount = addresses.data?.length;
  const recentOrder = orders.data?.[0];

  const openOrders = () => router.push("/account/orders");
  const openReturns = () => router.push("/account/returns");

  const recentSection = orders.isPending ? (
    <LoadingState label="Loading orders" style={{ flex: 0 }} />
  ) : orders.isError ? (
    <ErrorState message={orders.error.message} retrying={orders.isRefetching} onRetry={() => orders.refetch()} />
  ) : recentOrder ? (
    <View style={{ paddingTop: theme.space[4], paddingHorizontal: theme.size.screenX }}>
      <SectionHeader title="Most recent order" variant="overline" actionLabel="All orders" onAction={openOrders} />
      <OrderCard
        order={recentOrder}
        variant="compact"
        onPress={() => router.push({ pathname: "/account/orders/[id]", params: { id: recentOrder.id } })}
      />
    </View>
  ) : null;

  return (
    <Screen testID="screen-E1">
      <LargeTitle title="Account" />
      <ScrollView ref={scrollRef} contentContainerStyle={{ paddingBottom: theme.space[6] }}>
        {user ? <ProfileHeader user={user} onPress={() => router.push("/account/profile")} /> : null}
        <AccountTiles
          tiles={[
            { label: "Orders", count: orderCount, onPress: openOrders },
            { label: "Saved items", count: savedCount, onPress: () => openRoute("/saved") },
            { label: "Eligible to return", count: eligibleCount, onPress: openReturns },
          ]}
        />
        {recentSection}
        <View style={{ marginTop: theme.space[4], borderTopWidth: 1, borderTopColor: theme.c.line1 }}>
          <ListRow
            icon={Package}
            title="Orders"
            note={countNote(orderCount, (count) => `${pluralize(count, "order")} · track, reorder, return`)}
            onPress={openOrders}
          />
          <ListRow
            icon={RotateCcw}
            title="Returns"
            note={countNote(eligibleCount, (count) => `${pluralize(count, "item")} eligible for return`)}
            onPress={openReturns}
          />
          <ListRow
            icon={MapPin}
            title="Addresses"
            note={countNote(addressCount, (count) => pluralize(count, "saved address", "saved addresses"))}
            onPress={() => router.push("/account/addresses")}
          />
          <ListRow
            icon={ShieldCheck}
            title="Profile & security"
            note="Email, password, connected accounts"
            onPress={() => router.push("/account/profile")}
          />
          <AppearanceRow />
          <ListRow
            icon={LogOut}
            title="Sign out"
            note="Also clears checkout progress on this phone"
            onPress={confirmSignOut}
          />
        </View>
      </ScrollView>
    </Screen>
  );
}

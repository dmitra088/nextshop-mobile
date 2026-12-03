import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { BackHandler, Pressable, ScrollView } from "react-native";

import { ErrorState } from "@/components/error-state";
import { LoadingState } from "@/components/loading-state";
import { Screen } from "@/components/screen";
import { Text } from "@/components/text";
import { useOrder } from "@/data/queries/orders";
import { normalizeOrderId } from "@/domain/orders";
import { OrderNotFound } from "@/features/orders/order-not-found";
import { useOpenRoute } from "@/hooks/use-open-route";
import { firstParam } from "@/lib/params";
import { useTheme } from "@/theme/use-theme";

import { OrderConfirmation } from "./order-confirmation";

function DoneButton({ onPress }: { onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Done"
      onPress={onPress}
      style={({ pressed }) => ({
        minWidth: theme.size.hitTarget,
        minHeight: theme.size.hitTarget,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: theme.space[2],
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Text variant="navTitle">Done</Text>
    </Pressable>
  );
}

function useBackGoesHome(goHome: () => void) {
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        goHome();
        return true;
      });
      return () => subscription.remove();
    }, [goHome])
  );
}

export function OrderPlacedScreen() {
  const theme = useTheme();
  const openRoute = useOpenRoute();
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = normalizeOrderId(firstParam(params.id) ?? "");
  const query = useOrder(id);
  const goHome = () => openRoute("/");

  useBackGoesHome(goHome);

  const body = query.isPending ? (
    <LoadingState label="Loading order" />
  ) : query.isError ? (
    <ErrorState message={query.error.message} retrying={query.isRefetching} onRetry={() => query.refetch()} />
  ) : query.data ? (
    <OrderConfirmation order={query.data} />
  ) : (
    <OrderNotFound onShowOrders={() => openRoute("/account/orders")} />
  );

  return (
    <Screen edges={["bottom"]} testID="screen-D4">
      <Stack.Screen options={{ headerRight: () => <DoneButton onPress={goHome} /> }} />
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: theme.space[1],
          paddingHorizontal: theme.size.screenX,
          paddingBottom: theme.space[8],
        }}
      >
        {body}
      </ScrollView>
    </Screen>
  );
}

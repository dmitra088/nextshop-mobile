import { queryOptions, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/data/api";
import type { PlaceOrderInput } from "@/data/commerce/source";
import { AppError } from "@/data/errors";
import { queryKeys } from "@/data/queries/keys";
import { withAppError } from "@/data/query-client";
import { normalizeOrderId } from "@/domain/orders";
import { useSession } from "@/store/session";

export type PlaceOrderRequest = Omit<PlaceOrderInput, "email">;

export type TrackOrderRequest = { id: string; email: string };

export const useAccountEmail = () =>
  useSession((state) => (state.status === "signedIn" ? state.user?.email : undefined));

export function requireEmail(email: string | undefined) {
  if (!email) throw new AppError("unauthorized");
  return email;
}

export const ordersQuery = (email: string | undefined) =>
  queryOptions({
    queryKey: queryKeys.orders(email ?? ""),
    queryFn: email ? () => withAppError(() => api.listOrders(email)) : skipToken,
  });

export function useOrders() {
  const email = useAccountEmail();
  return useQuery(ordersQuery(email));
}

export function useOrder(id: string) {
  const email = useAccountEmail();
  const orderId = normalizeOrderId(id);
  return useQuery({
    queryKey: queryKeys.order(email ?? "", orderId),
    queryFn: email ? () => withAppError(async () => (orderId ? api.getOrder(email, orderId) : null)) : skipToken,
  });
}

export function useTrackOrder() {
  return useMutation({
    mutationFn: ({ id, email }: TrackOrderRequest) => withAppError(() => api.trackOrder(id, email)),
  });
}

export function usePlaceOrder() {
  const email = useAccountEmail();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: PlaceOrderRequest) =>
      withAppError(() => api.placeOrder({ ...request, email: requireEmail(email) })),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.order(order.email, order.id), order);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders(order.email), exact: true });
      queryClient.invalidateQueries({ queryKey: queryKeys.addresses(order.email) });
    },
  });
}

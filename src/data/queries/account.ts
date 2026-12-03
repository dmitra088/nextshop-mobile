import {
  queryOptions,
  skipToken,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useEffect } from "react";

import { api } from "@/data/api";
import type { ReturnInput } from "@/data/commerce/source";
import { AppError } from "@/data/errors";
import { queryKeys } from "@/data/queries/keys";
import { ordersQuery, requireEmail, useAccountEmail } from "@/data/queries/orders";
import { withAppError } from "@/data/query-client";
import { eligibleReturnItems } from "@/domain/orders";
import { onSessionEnd, sessionToken, useSession } from "@/store/session";

export type ReturnRequestInput = Omit<ReturnInput, "email">;

export type ProfileUpdate = { name: string };

export const returnsQuery = (email: string | undefined) =>
  queryOptions({
    queryKey: queryKeys.returns(email ?? ""),
    queryFn: email ? () => withAppError(() => api.listReturns(email)) : skipToken,
  });

export function useReturns() {
  const email = useAccountEmail();
  return useQuery(returnsQuery(email));
}

export function useReturnableItems() {
  const email = useAccountEmail();
  return useQueries({
    queries: [ordersQuery(email), returnsQuery(email)],
    combine: ([orders, returns]) => ({
      data: orders.data && returns.data ? eligibleReturnItems(orders.data, returns.data) : undefined,
      isPending: orders.isPending || returns.isPending,
      isError: orders.isError || returns.isError,
      isRefetching: orders.isRefetching || returns.isRefetching,
      error: orders.error ?? returns.error,
      refetch: () => Promise.all([orders.refetch(), returns.refetch()]),
    }),
  });
}

export function useRequestReturn() {
  const email = useAccountEmail();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReturnRequestInput) =>
      withAppError(() => api.requestReturn({ ...input, email: requireEmail(email) })),
    onSuccess: () => {
      if (email) queryClient.invalidateQueries({ queryKey: queryKeys.returns(email) });
    },
  });
}

export function useAddresses() {
  const email = useAccountEmail();
  return useQuery({
    queryKey: queryKeys.addresses(email ?? ""),
    queryFn: email ? () => withAppError(() => api.listAddresses(email)) : skipToken,
  });
}

function requireToken() {
  const token = sessionToken();
  if (!token) throw new AppError("unauthorized");
  return token;
}

export function useConnectedAccounts() {
  const email = useAccountEmail();
  return useQuery({
    queryKey: queryKeys.connectedAccounts(email ?? ""),
    queryFn: email ? () => withAppError(() => api.listConnectedAccounts(requireToken())) : skipToken,
  });
}

export function useUpdateProfile() {
  const updateName = useSession((state) => state.updateName);
  return useMutation({
    mutationFn: ({ name }: ProfileUpdate) => withAppError(() => updateName(name)),
  });
}

export function removeAccountQueries(queryClient: QueryClient, email: string) {
  queryClient.removeQueries({ queryKey: queryKeys.account(email) });
}

export function useAccountCacheCleanup() {
  const queryClient = useQueryClient();
  useEffect(() => onSessionEnd((email) => removeAccountQueries(queryClient, email)), [queryClient]);
}

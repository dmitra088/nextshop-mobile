import { useAddresses } from "@/data/queries/account";
import { uniqueAddresses } from "@/domain/checkout";
import { useCheckout } from "@/store/checkout";

export function useShippedAddresses() {
  const draftAddress = useCheckout((state) => state.draft.address);
  const addresses = useAddresses();
  const data = addresses.data
    ? uniqueAddresses(draftAddress ? [draftAddress, ...addresses.data] : addresses.data)
    : undefined;

  return {
    data,
    isPending: addresses.isPending,
    isError: addresses.isError,
    error: addresses.error,
    isRefetching: addresses.isRefetching,
    refetch: addresses.refetch,
  };
}

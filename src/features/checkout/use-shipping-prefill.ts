import { useAddresses } from "@/data/queries/account";
import type { Address } from "@/domain/types";
import { useCheckout } from "@/store/checkout";
import { useSession } from "@/store/session";

export function useShippingPrefill(): Address | undefined {
  const typed = useCheckout((state) => state.addressInput);
  const draft = useCheckout((state) => state.draft.address);
  const accountName = useSession((state) => state.user?.name);
  const addresses = useAddresses();

  if (typed) return typed;
  if (draft) return draft;
  if (addresses.isLoading) return undefined;
  const recent = addresses.data?.[0];
  return {
    name: accountName || recent?.name || "",
    line1: recent?.line1 ?? "",
    city: recent?.city ?? "",
    postcode: recent?.postcode ?? "",
    phone: recent?.phone ?? "",
  };
}

import type { ReturnableItem } from "@/domain/orders";

type ReturnChoice = ReturnableItem & { value: string };

export const NOTHING_TO_RETURN = "Nothing to return right now. Delivered items can be returned for 30 days.";

export const returnRequestedCopy = (orderId: string) =>
  `Return requested for order ${orderId}. We've emailed you a prepaid label — drop the parcel at any courier point within 14 days.`;

export const returnValue = (orderId: string, productId: string) => `${orderId}:${productId}`;

export const returnableUnits = (items: readonly ReturnableItem[]) => items.reduce((sum, { item }) => sum + item.qty, 0);

export function returnChoices(items: readonly ReturnableItem[]): ReturnChoice[] {
  const seen = new Set<string>();
  return items.flatMap((entry) => {
    const value = returnValue(entry.order.id, entry.item.productId);
    if (seen.has(value)) return [];
    seen.add(value);
    return [{ ...entry, value }];
  });
}

export const preselectedChoice = (choices: readonly ReturnChoice[], orderId?: string, productId?: string) =>
  choices.find(({ order, item }) => order.id === orderId && (!productId || item.productId === productId)) ?? choices[0];

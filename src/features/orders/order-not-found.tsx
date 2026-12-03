import { Button } from "@/components/button";
import { EmptyState } from "@/components/empty-state";
import { ORDER_NOT_FOUND } from "@/domain/orders";

export function OrderNotFound({ onShowOrders }: { onShowOrders: () => void }) {
  return (
    <EmptyState
      message={ORDER_NOT_FOUND}
      actions={<Button variant="secondary" label="All orders" onPress={onShowOrders} />}
    />
  );
}

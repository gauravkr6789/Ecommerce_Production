import { useMemo } from "react";
import { useDeliveryOrders, useCompletedDeliveryOrders } from "./useDeliveryOrders.js";

export const useDeliveryStats = () => {
  const active = useDeliveryOrders();
  const completed = useCompletedDeliveryOrders();
  const stats = useMemo(() => {
    const orders = active.data || [];
    return {
      assigned: orders.filter((o) => o.deliveryStatus === "assigned").length,
      accepted: orders.filter((o) => o.deliveryStatus === "accepted").length,
      inTransit: orders.filter((o) => ["picked-up", "out-for-delivery"].includes(o.deliveryStatus)).length,
      completed: (completed.data || []).length,
    };
  }, [active.data, completed.data]);
  return { ...stats, isLoading: active.isLoading || completed.isLoading, isError: active.isError || completed.isError };
};

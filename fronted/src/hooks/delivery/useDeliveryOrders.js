import { useQuery } from "@tanstack/react-query";
import { getAssignedDeliveryOrders, getCompletedDeliveryOrders } from "../../services/delivery/deliveryService.js";

export const useDeliveryOrders = () => useQuery({
  queryKey: ["delivery", "assigned"],
  queryFn: getAssignedDeliveryOrders,
  refetchInterval: 30000,
});
export const useCompletedDeliveryOrders = () => useQuery({
  queryKey: ["delivery", "completed"],
  queryFn: getCompletedDeliveryOrders,
});

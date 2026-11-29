import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminOrders, updateAdminOrderStatus } from "../../services/admin.service.js";
import { toast } from "react-toastify";
export const useAdminOrders = () => {
 const client=useQueryClient();
 const query=useQuery({queryKey:["admin","orders"],queryFn:getAdminOrders});
 const update=useMutation({mutationFn:updateAdminOrderStatus,onSuccess:async()=>{toast.success("Order status updated");await client.invalidateQueries({queryKey:["admin","orders"]});},onError:e=>toast.error(e.response?.data?.message||"Order update failed")});
 return {...query,update};
};

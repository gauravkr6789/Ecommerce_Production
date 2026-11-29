import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminUsers, updateAdminUserRole } from "../../services/admin.service.js";
import { toast } from "react-toastify";
export const useAdminUsers = () => {
 const client=useQueryClient();
 const query=useQuery({queryKey:["admin","users"],queryFn:getAdminUsers});
 const updateRole=useMutation({mutationFn:updateAdminUserRole,onSuccess:async()=>{toast.success("User role updated");await client.invalidateQueries({queryKey:["admin","users"]});},onError:e=>toast.error(e.response?.data?.message||"Role update failed")});
 return {...query,updateRole};
};

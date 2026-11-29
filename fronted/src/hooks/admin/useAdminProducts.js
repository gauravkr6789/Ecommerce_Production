import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAdminProducts } from "../../services/admin.service.js";
import { deleteProduct } from "../../services/product.service.js";
import { toast } from "react-toastify";
export const useAdminProducts = () => {
 const client=useQueryClient();
 const query=useQuery({queryKey:["admin","products"],queryFn:getAdminProducts});
 const remove=useMutation({mutationFn:deleteProduct,onSuccess:async()=>{toast.success("Product deleted");await Promise.all([client.invalidateQueries({queryKey:["admin","products"]}), client.invalidateQueries({queryKey:["products"]})]);},onError:e=>toast.error(e.response?.data?.message||"Delete failed")});
 return {...query,remove};
};

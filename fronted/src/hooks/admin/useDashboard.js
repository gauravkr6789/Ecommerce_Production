import { useQuery } from "@tanstack/react-query";
import { getAdminDashboardStats, getAdminMonthlySales, getAdminTopProducts } from "../../services/admin.service.js";
export const useDashboard = () => {
 const stats=useQuery({queryKey:["admin","dashboard-stats"],queryFn:getAdminDashboardStats});
 const sales=useQuery({queryKey:["admin","monthly-sales"],queryFn:getAdminMonthlySales});
 const topProducts=useQuery({queryKey:["admin","top-products"],queryFn:getAdminTopProducts});
 return {stats,sales,topProducts};
};

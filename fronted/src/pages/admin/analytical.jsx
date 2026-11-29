import { useQuery } from "@tanstack/react-query";
import { BarChart3, TrendingUp, ShoppingBag } from "lucide-react";
import SalesChart from "../../components/admin/saleCharts.jsx";
import { getAdminDashboardStats, getAdminMonthlySales } from "../../services/admin.service.js";
import TopProducts from "../../components/admin/TopProducts.jsx";
export default function Analytics() {
 const stats=useQuery({queryKey:["admin","dashboard-stats"],queryFn:getAdminDashboardStats});
 const sales=useQuery({queryKey:["admin","monthly-sales"],queryFn:getAdminMonthlySales});
 const items=[
  {label:"Total Revenue",value:`₹${Number(stats.data?.totalRevenue||0).toLocaleString("en-IN")}`,Icon:TrendingUp},
  {label:"Total Orders",value:Number(stats.data?.totalOrders||0).toLocaleString("en-IN"),Icon:ShoppingBag},
  {label:"Monthly Data Points",value:(sales.data||[]).length,Icon:BarChart3},
 ];
 return <div className="space-y-6"><div><h1 className="text-2xl font-bold">Analytics</h1><p className="mt-1 text-sm text-slate-500">Live revenue and order statistics from the database.</p></div><div className="grid gap-4 sm:grid-cols-3">{items.map(({label,value,Icon})=><div key={label} className="rounded-2xl border bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><Icon className="mb-4 text-indigo-600" size={23}/><p className="text-sm text-slate-500">{label}</p><h2 className="mt-2 text-2xl font-bold">{stats.isLoading||sales.isLoading?"Loading...":value}</h2></div>)}</div><div className="rounded-2xl border bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="mb-5 font-bold">Monthly Revenue</h2><SalesChart/></div><TopProducts/></div>;
}

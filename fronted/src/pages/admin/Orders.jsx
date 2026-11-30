import { useMemo, useState } from "react";
import { useAdminOrders } from "../../hooks/admin/useAdminOrders.js";
import SearchField from "../../components/ui/SearchField.jsx";

const availableStatuses = order => {
  const current = order.orderStatus || "pending";
  if (["cancelled", "delivered"].includes(current)) return [current];
  if (order.paymentStatus === "paid") return [current, ...(["pending", "placed"].includes(current) ? ["confirmed"] : current === "confirmed" ? ["processing"] : [])];
  return [current, "cancelled"];
};

export default function Orders() {
  const { data: orders = [], isLoading, isError, update } = useAdminOrders();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(o => [o._id, o.user?.username, o.user?.email, o.paymentStatus, o.orderStatus, o.deliveryStatus, o.razorpayOrderId, o.razorpayPaymentId].some(v => String(v || "").toLowerCase().includes(q)));
  }, [orders, search]);
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Orders</h1><p className="text-sm text-slate-500">Manage customer orders and fulfillment status.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search order, customer, payment or status..." /></div>
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><table className="w-full min-w-[780px] text-left text-sm"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800"><tr><th className="p-4">Order</th><th className="p-4">Customer</th><th className="p-4">Amount</th><th className="p-4">Payment</th><th className="p-4">Order status</th><th className="p-4">Delivery</th></tr></thead><tbody className="divide-y dark:divide-slate-800">
    {isLoading ? <tr><td colSpan="6" className="p-8 text-center">Loading orders...</td></tr> : isError ? <tr><td colSpan="6" className="p-8 text-center text-red-500">Unable to load orders.</td></tr> : filtered.length === 0 ? <tr><td colSpan="6" className="p-8 text-center text-slate-500">{search ? "No orders match your search." : "No orders found."}</td></tr> : filtered.map(o => <tr key={o._id}><td className="p-4 font-medium">#{String(o._id).slice(-8).toUpperCase()}<p className="text-xs text-slate-400">{o.createdAt ? new Date(o.createdAt).toLocaleDateString() : ""}</p></td><td className="p-4">{o.user?.username || o.user?.email || "Customer"}</td><td className="p-4">₹{Number(o.totalAmount || 0).toLocaleString("en-IN")}</td><td className="p-4 capitalize">{o.paymentStatus || "—"}</td><td className="p-4"><select disabled={update.isPending} value={o.orderStatus || "pending"} onChange={e => update.mutate({ id: o._id, orderStatus: e.target.value })} className="rounded-lg border bg-transparent px-2 py-2 dark:border-slate-700">{availableStatuses(o).map(st => <option key={st} value={st}>{st}</option>)}</select></td><td className="p-4 capitalize">{(o.deliveryStatus || "unassigned").replaceAll("-", " ")}</td></tr>)}
    </tbody></table></div>
  </section>;
}

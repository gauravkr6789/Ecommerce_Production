import { useMemo, useState } from "react";
import { ClipboardList, CheckCircle2, Truck, Clock3 } from "lucide-react";
import { useDeliveryStats } from "../../hooks/delivery/useDeliveryStats.js";
import { useDeliveryOrders } from "../../hooks/delivery/useDeliveryOrders.js";
import DeliveryStatsCard from "../../components/delivery/DeliveryStatsCard.jsx";
import DeliveryOrderTable from "../../components/delivery/DeliveryOrderTable.jsx";
import SearchField from "../../components/ui/SearchField.jsx";
export default function DeliveryDashboard() {
 const stats=useDeliveryStats(); const orders=useDeliveryOrders();
 const [search,setSearch]=useState("");
 const filtered=useMemo(()=>{const list=orders.data||[];const q=search.trim().toLowerCase();return q?list.filter(o=>[o._id,o.user?.username,o.user?.email,o.deliveryStatus,o.orderStatus].some(v=>String(v||"").toLowerCase().includes(q))):list;},[orders.data,search]);
 return <div className="space-y-7"><div><h1 className="text-2xl font-bold">Delivery Dashboard</h1><p className="mt-1 text-sm text-slate-500">Your delivery activity at a glance.</p></div>
 <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><DeliveryStatsCard label="Assigned" value={stats.assigned} icon={ClipboardList} tone="amber"/><DeliveryStatsCard label="Accepted" value={stats.accepted} icon={Clock3} tone="blue"/><DeliveryStatsCard label="In Transit" value={stats.inTransit} icon={Truck}/><DeliveryStatsCard label="Completed" value={stats.completed} icon={CheckCircle2} tone="green"/></div>
 <section className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold">Current assignments</h2><p className="text-sm text-slate-500">Orders currently assigned to you.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search your assigned orders..." /></div>{orders.isLoading?<p>Loading assigned orders...</p>:orders.isError?<p className="text-red-500">Unable to load assigned orders.</p>:<DeliveryOrderTable orders={filtered}/>}</section></div>;
}

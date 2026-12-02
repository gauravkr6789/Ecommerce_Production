import { useMemo, useState } from "react";
import { useDeliveryOrders } from "../../hooks/delivery/useDeliveryOrders.js";
import DeliveryOrderTable from "../../components/delivery/DeliveryOrderTable.jsx";
import SearchField from "../../components/ui/SearchField.jsx";

export default function AssignedOrders() {
  const { data = [], isLoading, isError } = useDeliveryOrders();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? data.filter(order => [order._id, order.user?.username, order.user?.email, order.orderStatus, order.deliveryStatus, order.shippingAddress?.fullName, order.shippingAddress?.phone].some(value => String(value || "").toLowerCase().includes(q))) : data;
  }, [data, search]);
  return <div className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Assigned Orders</h1><p className="text-sm text-slate-500">Accept assignments and update delivery progress.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search order ID, customer, email or status..." /></div>
    {isLoading ? <p>Loading orders...</p> : isError ? <p className="text-red-500">Could not load orders.</p> : <DeliveryOrderTable orders={filtered}  />}
    {!isLoading && !isError && search && filtered.length === 0 && <p className="text-sm text-slate-500">No deliveries match your search.</p>}
  </div>;
}

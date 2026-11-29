import { useDeliveryOrders } from "../../hooks/delivery/useDeliveryOrders.js";
import DeliveryOrderTable from "../../components/delivery/DeliveryOrderTable.jsx";
export default function AssignedOrders() { const {data=[],isLoading,isError}=useDeliveryOrders(); return <div className="space-y-5"><div><h1 className="text-2xl font-bold">Assigned Orders</h1><p className="text-sm text-slate-500">Accept assignments and update delivery progress.</p></div>{isLoading?<p>Loading orders...</p>:isError?<p className="text-red-500">Could not load orders.</p>:<DeliveryOrderTable orders={data}/>}</div>; }

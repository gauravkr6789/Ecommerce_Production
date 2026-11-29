import DeliveryOrderCard from "./DeliveryOrderCard.jsx";
import DeliveryEmptyState from "./DeliveryEmptyState.jsx";
export default function DeliveryOrderTable({ orders=[], completed=false }) { return orders.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{orders.map(order=><DeliveryOrderCard key={order._id} order={order} showLink={!completed}/>)}</div> : <DeliveryEmptyState/>; }

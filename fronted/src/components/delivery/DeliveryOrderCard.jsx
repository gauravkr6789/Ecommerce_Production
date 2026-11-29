import { Link } from "react-router-dom";
import { MapPin, Package } from "lucide-react";
import DeliveryStatusBadge from "./DeliveryStatusBadge.jsx";
export default function DeliveryOrderCard({ order, showLink = true }) {
 const address=order.shippingAddress || {};
 return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-slate-500">Order #{String(order._id).slice(-8).toUpperCase()}</p><h3 className="mt-1 font-bold">{address.fullName || order.user?.username || "Customer"}</h3></div><DeliveryStatusBadge status={order.deliveryStatus}/></div><div className="mt-4 space-y-2 text-sm text-slate-600 dark:text-slate-300"><p className="flex gap-2"><MapPin size={16}/>{[address.address,address.city,address.state,address.pincode].filter(Boolean).join(", ") || "Address not available"}</p><p className="flex gap-2"><Package size={16}/>{order.items?.length || 0} item(s) · ₹{Number(order.totalAmount||0).toLocaleString("en-IN")}</p></div>{showLink && <Link to={`/delivery/orders/${order._id}`} className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">View order</Link>}</article>;
}

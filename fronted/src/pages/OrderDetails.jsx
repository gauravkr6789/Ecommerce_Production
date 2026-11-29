import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, PackageCheck, Truck } from "lucide-react";
import { getOrderById } from "../services/order.service.js";
import { downloadInvoice } from "../services/invoice.service.js";
import { toast } from "react-toastify";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getMyRefunds, getOrderTracking, requestOrderRefund } from "../services/order.service.js";
import { useState } from "react";

const stages = [
  { key: "confirmed", label: "Order confirmed" },
  { key: "processing", label: "Preparing your order" },
  { key: "assigned", label: "Delivery partner assigned" },
  { key: "picked-up", label: "Picked up" },
  { key: "out-for-delivery", label: "Out for delivery" },
  { key: "delivered", label: "Delivered" },
];
const stageRank = { confirmed: 0, processing: 1, assigned: 2, accepted: 2, "picked-up": 3, "out-for-delivery": 4, delivered: 5 };

export default function OrderDetails() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [refundReason, setRefundReason] = useState("");
  const [showRefundForm, setShowRefundForm] = useState(false);
  const { data, isLoading, isError } = useQuery({ queryKey: ["my-order", id], queryFn: () => getOrderById(id) });
  const { data: tracking } = useQuery({ queryKey: ["order-tracking", id], queryFn: () => getOrderTracking(id), enabled: Boolean(id), refetchInterval: 30000 });
  const { data: refunds = [] } = useQuery({ queryKey: ["my-refunds"], queryFn: getMyRefunds });
  const orderRefund = refunds.find(refund => String(refund.order?._id || refund.order) === String(id));
  const refundMutation = useMutation({ mutationFn: requestOrderRefund, onSuccess: async () => { toast.success("Refund request submitted"); setShowRefundForm(false); setRefundReason(""); await queryClient.invalidateQueries({ queryKey: ["my-order", id] }); await queryClient.invalidateQueries({ queryKey: ["my-refunds"] }); }, onError: error => toast.error(error.response?.data?.message || "Refund request failed") });
  const order = data?.order;
  const invoice = async () => { try { await downloadInvoice(id); toast.success("Invoice downloaded"); } catch (error) { toast.error(error.response?.data?.message || "Invoice download failed"); } };
  if (isLoading) return <div className="mx-auto max-w-3xl p-8 text-slate-500">Loading order...</div>;
  if (isError || !order) return <div className="mx-auto max-w-3xl p-8 text-red-500">Order not found.</div>;
  const liveDeliveryStatus = tracking?.deliveryStatus || order.deliveryStatus;
  const liveOrderStatus = tracking?.orderStatus || order.orderStatus;
  const currentRank = stageRank[liveDeliveryStatus] ?? stageRank[liveOrderStatus] ?? -1;
  return <div className="mx-auto max-w-4xl space-y-5 px-4 py-8">
    <Link to="/orders" className="text-sm font-semibold text-indigo-600">← My Orders</Link>
    <header><p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Order #{String(order._id).slice(-8).toUpperCase()}</p><h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">Order details</h1><p className="mt-1 text-sm text-slate-500">Placed {new Date(order.createdAt).toLocaleString()}</p></header>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Delivery progress</h2><p className="mt-1 text-sm capitalize text-slate-500">Order: {liveOrderStatus} · Delivery: {liveDeliveryStatus} · Payment: {order.paymentStatus}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${order.paymentStatus === "paid" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{order.paymentStatus}</span></div>
      {order.orderStatus === "cancelled" ? <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">This order has been cancelled.</p> : <div className="mt-6 grid gap-4 sm:grid-cols-3">{stages.map((stage,index)=>{const complete=currentRank>=index;return <div key={stage.key} className="flex items-start gap-3"><span className={`mt-0.5 ${complete?"text-emerald-600":"text-slate-300"}`}>{complete?<CheckCircle2 size={20}/>:<Circle size={20}/>}</span><div><p className={`text-sm font-semibold ${complete?"text-slate-900 dark:text-white":"text-slate-400"}`}>{stage.label}</p>{index===2&&(tracking?.deliveryPartner || order.deliveryPartner)&&<p className="mt-1 text-xs text-slate-500">{(tracking?.deliveryPartner || order.deliveryPartner).username} · {(tracking?.deliveryPartner || order.deliveryPartner).phone || (tracking?.deliveryPartner || order.deliveryPartner).email}</p>}</div></div>})}</div>}
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="mb-4 flex items-center gap-2"><PackageCheck className="text-indigo-600"/><h2 className="font-bold">Items</h2></div>{order.items?.map((item,index)=><div key={`${item.product?._id||item.name}-${index}`} className="flex justify-between gap-4 border-b border-slate-100 py-3 text-sm last:border-0 dark:border-slate-800"><span>{item.name} × {item.quantity}</span><span className="font-semibold">₹{Number(item.subtotal||0).toLocaleString("en-IN")}</span></div>)}<div className="mt-4 space-y-2 border-t pt-4 text-sm dark:border-slate-800"><div className="flex justify-between"><span className="text-slate-500">Subtotal</span><span>₹{Number(order.subtotal||0).toLocaleString("en-IN")}</span></div><div className="flex justify-between"><span className="text-slate-500">Discount</span><span>− ₹{Number(order.discount||0).toLocaleString("en-IN")}</span></div><div className="flex justify-between text-base font-bold"><span>Order total</span><span>₹{Number(order.totalAmount||0).toLocaleString("en-IN")}</span></div></div>{["paid", "refunded"].includes(order.paymentStatus)&&<button onClick={invoice} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"><FileText size={16}/>Download invoice PDF</button>}</section>
    {order.paymentStatus === "paid" && (!orderRefund || ["failed", "cancelled"].includes(orderRefund.status)) && <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold">Need a refund?</h2><p className="mt-1 text-sm text-slate-500">Submit a full refund request for this paid order. The store team will review it.</p></div><button onClick={()=>setShowRefundForm(value=>!value)} className="rounded-xl border border-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-600">{showRefundForm?"Close":"Request refund"}</button></div>{showRefundForm&&<form onSubmit={event=>{event.preventDefault();if(refundReason.trim().length<5){toast.error("Please provide a reason (at least 5 characters)");return;}refundMutation.mutate({orderId:id,amount:Number(order.totalAmount),reason:refundReason.trim()});}} className="mt-4 space-y-3"><label className="block text-sm font-semibold">Reason for refund<textarea required minLength={5} maxLength={1000} rows={3} value={refundReason} onChange={event=>setRefundReason(event.target.value)} placeholder="Tell us why you are requesting a refund..." className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent p-3 text-sm font-normal outline-none focus:border-indigo-500 dark:border-slate-700"/></label><p className="text-xs text-slate-500">Requested amount: ₹{Number(order.totalAmount||0).toLocaleString("en-IN")} (full refund only)</p><button disabled={refundMutation.isPending} className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{refundMutation.isPending?"Submitting...":"Submit refund request"}</button></form>}</section>}
    {orderRefund && <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold">Refund status</h2><div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-500">₹{Number(orderRefund.amount||0).toLocaleString("en-IN")} · {orderRefund.reason}</p><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${orderRefund.status==="processed"?"bg-emerald-50 text-emerald-700":orderRefund.status==="failed"||orderRefund.status==="cancelled"?"bg-red-50 text-red-700":"bg-amber-50 text-amber-700"}`}>{orderRefund.status}</span></div></section>}
    <section className="rounded-2xl border border-slate-200 bg-white p-5 text-sm dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold">Shipping address</h2><p className="mt-2 font-medium">{order.shippingAddress?.fullName}</p><p className="mt-1 text-slate-500">{[order.shippingAddress?.address,order.shippingAddress?.city,order.shippingAddress?.state,order.shippingAddress?.pincode].filter(Boolean).join(", ")}</p><p className="mt-1 text-slate-500">{order.shippingAddress?.phone}</p></section>
  </div>;
}

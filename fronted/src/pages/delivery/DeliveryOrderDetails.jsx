import { useParams, Link } from "react-router-dom";
import { useDeliveryOrders } from "../../hooks/delivery/useDeliveryOrders.js";
import { useUpdateDeliveryStatus } from "../../hooks/delivery/useUpdateDeliveryStatus.js";
import DeliveryOrderDetailsCard from "../../components/delivery/DeliveryOrderDetails.jsx";
import { useState } from "react";
export default function DeliveryOrderDetailsPage() {
 const {id}=useParams(); const {data=[],isLoading}=useDeliveryOrders(); const {action,sendOtp,verifyOtp}=useUpdateDeliveryStatus(); const [otp,setOtp]=useState("");
 const order=data.find(o=>o._id===id);
 if(isLoading) return <p>Loading order...</p>;
 if(!order) return <div><p>Order not found in your active assignments.</p><Link to="/delivery/assigned" className="text-indigo-600">Back to assigned orders</Link></div>;
 const busy=action.isPending||sendOtp.isPending||verifyOtp.isPending;
 const run=(name)=>action.mutate({orderId:id,action:name});
 return <div className="mx-auto max-w-3xl space-y-5"><div><Link to="/delivery/assigned" className="text-sm text-indigo-600">← Back to orders</Link><h1 className="mt-3 text-2xl font-bold">Delivery details</h1></div><DeliveryOrderDetailsCard order={order}/><section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><h2 className="font-bold">Update delivery</h2><div className="mt-4 flex flex-wrap gap-3">
 {order.deliveryStatus==="assigned"&&<><button disabled={busy} onClick={()=>run("accept")} className="rounded-xl bg-indigo-600 px-4 py-2 text-white disabled:opacity-50">Accept order</button><button disabled={busy} onClick={()=>run("reject")} className="rounded-xl border px-4 py-2 disabled:opacity-50">Reject</button></>}
 {order.deliveryStatus==="accepted"&&<button disabled={busy} onClick={()=>run("picked-up")} className="rounded-xl bg-indigo-600 px-4 py-2 text-white">Mark picked up</button>}
 {order.deliveryStatus==="picked-up"&&<button disabled={busy} onClick={()=>run("out-for-delivery")} className="rounded-xl bg-indigo-600 px-4 py-2 text-white">Out for delivery</button>}
 {order.deliveryStatus==="out-for-delivery"&&<><button disabled={busy} onClick={()=>sendOtp.mutate(id)} className="rounded-xl border border-indigo-600 px-4 py-2 text-indigo-600">Send customer OTP</button><div className="flex w-full flex-wrap gap-2"><input value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="6-digit customer OTP" inputMode="numeric" className="min-w-0 flex-1 rounded-xl border bg-transparent px-3 py-2"/><button disabled={busy||otp.length!==6} onClick={()=>verifyOtp.mutate({orderId:id,otp},{onSuccess:()=>setOtp("")})} className="rounded-xl bg-emerald-600 px-4 py-2 text-white disabled:opacity-50">Verify & deliver</button></div></>}
 </div><p className="mt-3 text-xs text-slate-500">Customer OTP is sent to the customer's registered email address.</p></section></div>;
}

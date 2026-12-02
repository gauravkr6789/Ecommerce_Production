import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { cancelUserOrder, getUserOrders } from "../services/order.service.js";
import { downloadInvoice } from "../services/invoice.service.js";
import SearchField from "../components/ui/SearchField.jsx";

export default function Orders() {
 const client=useQueryClient();
 const {data,isLoading,isError}=useQuery({queryKey:["my-orders"],queryFn:getUserOrders});
 const cancel=useMutation({mutationFn:cancelUserOrder,onSuccess:async()=>{toast.success("Order cancelled");await Promise.all([client.invalidateQueries({queryKey:["my-orders"]}),client.invalidateQueries({queryKey:["account-orders"]})]);},onError:e=>toast.error(e.response?.data?.message||"Unable to cancel order")});
 const orders=data?.orders||[];
 const [search,setSearch]=useState("");
 const filteredOrders=useMemo(()=>{const q=search.trim().toLowerCase();return q?orders.filter(o=>[o._id,o.orderStatus,o.paymentStatus,o.deliveryStatus,o.razorpayOrderId,o.razorpayPaymentId].some(v=>String(v||"").toLowerCase().includes(q))):orders;},[orders,search]);
 const invoice=async(id)=>{try{await downloadInvoice(id);toast.success("Invoice downloaded");}catch(e){toast.error(e.response?.data?.message||"Invoice download failed");}};
 return <div className="mx-auto max-w-5xl space-y-5 px-4 py-8"><div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">My Orders</h1><p className="text-sm text-slate-500">Track your purchases and download paid invoices.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search order ID or order status..." /></div>{isLoading?<p>Loading orders...</p>:isError?<p className="text-red-500">Unable to load your orders.</p>:filteredOrders.length===0?<div className="rounded-xl border p-10 text-center">{search?"No orders match your search.":"You have not placed any orders yet."} <Link className="text-indigo-600" to="/products">Shop now</Link></div>:<div className="space-y-4">{filteredOrders.map(o=><article key={o._id} className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-slate-500">Order #{String(o._id).slice(-8).toUpperCase()}</p><p className="mt-1 font-semibold">{new Date(o.createdAt).toLocaleString()}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize dark:bg-slate-800">{o.orderStatus}</span></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm"><span>{o.items?.length||0} item(s) · Payment: <b className="capitalize">{o.paymentStatus}</b></span><b>₹{Number(o.totalAmount||0).toLocaleString("en-IN")}</b></div><div className="mt-4 flex gap-3">{o.paymentStatus==="paid"&&<button onClick={()=>invoice(o._id)} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Download Invoice PDF</button>}<Link to={`/orders/${o._id}`} className="rounded-xl border px-4 py-2 text-sm">View details</Link>{o.paymentStatus!=="paid"&&o.orderStatus!=="cancelled"&&!o.deliveryPartner&&<button disabled={cancel.isPending} onClick={()=>{if(window.confirm("Cancel this unpaid order?"))cancel.mutate(o._id);}} className="rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-50">Cancel order</button>}</div></article>)}</div>}</div>;
}

import { Link, Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Heart, MapPin, Package, ShoppingCart, UserRound } from "lucide-react";
import { useAuth } from "../hooks/auth/useAuth.js";
import { useCart } from "../hooks/cart/useCart.js";
import useWishlist from "../hooks/wishlist/useWishlist.js";
import { getUserOrders } from "../services/order.service.js";
import { getAddresses } from "../services/address.service.js";

const statusStyle = status => status === "delivered" ? "bg-emerald-50 text-emerald-700" : status === "cancelled" ? "bg-red-50 text-red-700" : "bg-indigo-50 text-indigo-700";
export default function AccountDashboard() {
  const { user } = useAuth();
  const cart = useCart();
  const { wishlist = [] } = useWishlist();
  const ordersQuery = useQuery({ queryKey: ["account-orders"], queryFn: () => getUserOrders({ page: 1, limit: 5 }), enabled: user?.role === "user" });
  const addressesQuery = useQuery({ queryKey: ["addresses"], queryFn: getAddresses, enabled: user?.role === "user" });
  if (user?.role === "admin") return <Navigate to="/admin" replace/>;
  if (user?.role === "delivery") return <Navigate to="/delivery" replace/>;
  const orders = ordersQuery.data?.orders || [];
  const addressCount = addressesQuery.data?.data?.length || 0;
  const cards = [
    { label: "Total orders", value: ordersQuery.data?.pagination?.totalOrders ?? orders.length, icon: Package, to: "/orders", tone: "indigo" },
    { label: "Wishlist items", value: wishlist.length, icon: Heart, to: "/wishlist", tone: "rose" },
    { label: "Cart items", value: cart.data?.items?.reduce((sum,item)=>sum+Number(item.quantity||0),0) || 0, icon: ShoppingCart, to: "/cart", tone: "violet" },
    { label: "Saved addresses", value: addressCount, icon: MapPin, to: "/profile", tone: "emerald" },
  ];
  return <main className="min-h-screen bg-slate-50 px-4 py-9 dark:bg-slate-950"><div className="mx-auto max-w-7xl space-y-8"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-sm font-bold uppercase tracking-[0.16em] text-indigo-600">Customer account</p><h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">Welcome back, {user?.username || "Customer"}</h1><p className="mt-2 text-sm text-slate-500">Manage your orders, saved items and account details.</p></div><Link to="/products" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white">Continue shopping <ArrowUpRight size={16}/></Link></header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(card=>{const Icon=card.icon;return <Link key={card.label} to={card.to} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center justify-between"><span className="text-sm font-medium text-slate-500">{card.label}</span><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10"><Icon size={19}/></span></div><p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">{card.value}</p><p className="mt-2 text-xs font-semibold text-indigo-600">View details <span aria-hidden="true">→</span></p></Link>;})}</div>
    <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]"><section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800"><div><h2 className="font-bold text-slate-900 dark:text-white">Recent orders</h2><p className="mt-1 text-xs text-slate-500">Your latest purchases</p></div><Link to="/orders" className="text-sm font-semibold text-indigo-600">View all</Link></div>{ordersQuery.isLoading?<p className="p-8 text-center text-sm text-slate-500">Loading orders...</p>:ordersQuery.isError?<p className="p-8 text-center text-sm text-red-500">Unable to load orders.</p>:orders.length===0?<div className="p-10 text-center"><Package className="mx-auto text-slate-400"/><p className="mt-3 font-semibold">No orders yet</p><p className="mt-1 text-sm text-slate-500">Your purchases will appear here.</p><Link to="/products" className="mt-4 inline-block text-sm font-semibold text-indigo-600">Explore products</Link></div>:<div className="divide-y dark:divide-slate-800">{orders.slice(0,5).map(order=><div key={order._id} className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="text-sm font-semibold text-slate-900 dark:text-white">Order #{String(order._id).slice(-8).toUpperCase()}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()} · {order.items?.length||0} items</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${statusStyle(order.orderStatus)}`}>{order.orderStatus}</span><Link to={`/orders/${order._id}`} className="text-sm font-semibold text-indigo-600">Details</Link></div></div>)}</div>}</section>
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10"><UserRound/></span><div><h2 className="font-bold">Account details</h2><p className="text-xs text-slate-500">Your personal information</p></div></div><p className="mt-5 font-semibold">{user?.username}</p><p className="mt-1 break-all text-sm text-slate-500">{user?.email}</p><span className="mt-3 inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Email verified</span><Link to="/profile" className="mt-5 flex w-full items-center justify-center rounded-xl border px-4 py-3 text-sm font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">Edit profile & addresses</Link></aside></div>
  </div></main>;
}

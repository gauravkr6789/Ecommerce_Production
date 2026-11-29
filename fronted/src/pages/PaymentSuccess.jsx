import { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";

export default function PaymentSuccess() {
  const { orderId } = useParams();
  const client = useQueryClient();
  useEffect(() => {
    client.invalidateQueries({ queryKey: ["cart"] });
    client.invalidateQueries({ queryKey: ["my-orders"] });
    client.invalidateQueries({ queryKey: ["account-orders"] });
    client.invalidateQueries({ queryKey: ["my-order", orderId] });
  }, [client, orderId]);
  return <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-12 dark:bg-slate-950"><section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10"><CheckCircle2 size={42}/></span><h1 className="mt-6 text-3xl font-bold text-slate-900 dark:text-white">Payment successful</h1><p className="mt-3 text-sm text-slate-500">Your order has been placed. A confirmation email and invoice will be sent when email delivery is configured.</p><div className="mt-6 rounded-xl bg-slate-50 p-4 text-left dark:bg-slate-800"><p className="text-xs text-slate-500">Order ID</p><p className="mt-1 break-all font-semibold text-slate-900 dark:text-white">{orderId}</p></div><div className="mt-7 flex gap-3"><Link to="/orders" className="flex-1 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white">View orders</Link><Link to="/" className="flex-1 rounded-xl border py-3 text-sm font-semibold">Continue shopping</Link></div></section></main>;
}

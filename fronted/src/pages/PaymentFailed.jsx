import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { XCircle } from "lucide-react";
import { cancelUserOrder } from "../services/order.service.js";

export default function PaymentFailed() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const client = useQueryClient();
  const cancel = useMutation({ mutationFn: () => cancelUserOrder(orderId), onSuccess: async () => { toast.success("Unpaid order cancelled"); await Promise.all([client.invalidateQueries({ queryKey: ["my-orders"] }), client.invalidateQueries({ queryKey: ["account-orders"] })]); navigate("/orders", { replace: true }); }, onError: error => toast.error(error.response?.data?.message || "Unable to cancel order. Check your order status.") });
  return <main className="flex min-h-[70vh] items-center justify-center bg-slate-50 px-5 py-12 dark:bg-slate-950"><section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900"><span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-red-50 text-red-500 dark:bg-red-500/10"><XCircle size={42}/></span><h1 className="mt-6 text-3xl font-bold text-slate-900 dark:text-white">Payment not completed</h1><p className="mt-3 text-sm text-slate-500">Your payment could not be confirmed. If a payment was captured, check My Orders before retrying.</p><div className="mt-6 rounded-xl bg-slate-50 p-4 text-left dark:bg-slate-800"><p className="text-xs text-slate-500">Order ID</p><p className="mt-1 break-all font-semibold">{orderId}</p></div><div className="mt-7 grid gap-3 sm:grid-cols-2"><Link to="/checkout" className="rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white">Try checkout again</Link><button disabled={cancel.isPending} onClick={()=>{if(window.confirm("Cancel this unpaid order?"))cancel.mutate();}} className="rounded-xl border border-red-200 py-3 text-sm font-semibold text-red-600 disabled:opacity-50">{cancel.isPending?"Cancelling...":"Cancel unpaid order"}</button></div><Link to="/orders" className="mt-5 inline-block text-sm font-semibold text-indigo-600">View my orders</Link></section></main>;
}

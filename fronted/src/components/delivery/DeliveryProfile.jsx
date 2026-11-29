import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Save, ShieldCheck } from "lucide-react";
import { useAuth } from "../../hooks/auth/useAuth.js";
import axiosInstance from "../../services/Axios.js";

export default function DeliveryProfile() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ username: user?.username || "", phone: user?.phone || "" });
  useEffect(() => setForm({ username: user?.username || "", phone: user?.phone || "" }), [user?.username, user?.phone]);
  const mutation = useMutation({
    mutationFn: async (payload) => (await axiosInstance.patch("/auth/profile", payload)).data.data.user,
    onSuccess: (updatedUser) => { queryClient.setQueryData(["user"], updatedUser); toast.success("Profile updated"); },
    onError: (error) => toast.error(error.response?.data?.message || "Profile update failed"),
  });
  return <form onSubmit={(event) => { event.preventDefault(); mutation.mutate(form); }} className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10"><ShieldCheck/></span><div><h2 className="text-lg font-bold">Delivery partner profile</h2><p className="text-sm text-slate-500">Keep your contact information up to date.</p></div></div>
    <label htmlFor="delivery-name" className="mb-2 block text-sm font-semibold">Full name</label><input id="delivery-name" required minLength={2} maxLength={60} value={form.username} onChange={e=>setForm({...form,username:e.target.value})} className="mb-4 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 outline-none focus:border-indigo-500 dark:border-slate-700"/>
    <label htmlFor="delivery-email" className="mb-2 block text-sm font-semibold">Email address</label><input id="delivery-email" disabled value={user?.email||""} className="mb-4 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 dark:border-slate-700 dark:bg-slate-800"/>
    <label htmlFor="delivery-phone" className="mb-2 block text-sm font-semibold">Phone number</label><input id="delivery-phone" type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Add contact number" className="mb-6 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 outline-none focus:border-indigo-500 dark:border-slate-700"/>
    <div className="mb-5 flex flex-wrap gap-3 text-xs"><span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">{user?.isVerified?"Email verified":"Email pending"}</span><span className="rounded-full bg-indigo-50 px-3 py-1 font-semibold capitalize text-indigo-700">{user?.role||"delivery"} account</span></div>
    <button disabled={mutation.isPending} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"><Save size={16}/>{mutation.isPending?"Saving...":"Save profile"}</button>
  </form>;
}

import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-toastify";
import { Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../../hooks/auth/useAuth.js";
import axiosInstance from "../../services/Axios.js";

export default function Settings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ username: user?.username || "", phone: user?.phone || "" });
  useEffect(() => setForm({ username: user?.username || "", phone: user?.phone || "" }), [user?.username, user?.phone]);
  const update = useMutation({
    mutationFn: async (payload) => (await axiosInstance.patch("/auth/profile", payload)).data.data.user,
    onSuccess: (updatedUser) => { queryClient.setQueryData(["user"], updatedUser); toast.success("Profile updated successfully"); },
    onError: (error) => toast.error(error.response?.data?.message || "Unable to update profile"),
  });
  const submit = (event) => { event.preventDefault(); update.mutate(form); };

  return <div className="mx-auto max-w-4xl space-y-6">
    <header><p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-600">Account preferences</p><h1 className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">Admin settings</h1><p className="mt-2 text-sm text-slate-500">Manage the administrator profile used across the store workspace.</p></header>
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10"><UserRound/></span><div><h2 className="font-bold text-slate-900 dark:text-white">Personal information</h2><p className="text-sm text-slate-500">Update your display name and contact number.</p></div></div>
        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300" htmlFor="admin-name">Admin name</label>
        <input id="admin-name" required minLength={2} maxLength={60} value={form.username} onChange={e=>setForm({...form,username:e.target.value})} className="mb-5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 outline-none focus:border-indigo-500 dark:border-slate-700"/>
        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300" htmlFor="admin-email">Login email</label>
        <input id="admin-email" value={user?.email || ""} disabled className="mb-5 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 dark:border-slate-700 dark:bg-slate-800"/>
        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300" htmlFor="admin-phone">Phone</label>
        <input id="admin-phone" type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="Add a contact number" className="mb-6 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 outline-none focus:border-indigo-500 dark:border-slate-700"/>
        <button disabled={update.isPending} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"><Save size={16}/>{update.isPending?"Saving...":"Save profile"}</button>
      </form>
      <aside className="rounded-2xl border border-slate-200 bg-gradient-to-br from-indigo-50 to-white p-6 dark:border-slate-800 dark:from-indigo-950/40 dark:to-slate-900">
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-white text-emerald-600 shadow-sm dark:bg-slate-800"><ShieldCheck/></span><h2 className="mt-5 text-lg font-bold text-slate-900 dark:text-white">Account security</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Your admin access is protected by server-side role checks. Public registration cannot create administrator accounts.</p><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between gap-3"><span className="text-slate-500">Role</span><b className="capitalize text-slate-900 dark:text-white">{user?.role || "admin"}</b></div><div className="flex justify-between gap-3"><span className="text-slate-500">Email verification</span><b className="text-emerald-600">{user?.isVerified ? "Verified" : "Pending"}</b></div><div className="flex justify-between gap-3"><span className="text-slate-500">Account status</span><b className="text-emerald-600">{user?.isActive ? "Active" : "Disabled"}</b></div></div>
      </aside>
    </div>
  </div>;
}

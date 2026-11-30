import { useMemo, useState } from "react";
import { useAdminUsers } from "../../hooks/admin/useAdminUsers.js";
import SearchField from "../../components/ui/SearchField.jsx";

export default function Customers() {
  const { data: users = [], isLoading, isError, updateRole } = useAdminUsers();
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(u => [u.username, u.email, u.phone, u.role, u.isVerified ? "verified" : "pending"].some(v => String(v ?? "").toLowerCase().includes(q)));
  }, [users, search]);
  return <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold">Customers & Users</h1><p className="text-sm text-slate-500">View registered accounts and assign verified users to delivery.</p></div><SearchField value={search} onChange={setSearch} placeholder="Search name, email, phone or role..." /></div>
    <div className="overflow-x-auto rounded-xl border bg-white dark:border-slate-800 dark:bg-slate-900"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-slate-500 dark:bg-slate-800"><tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Verification</th><th className="p-4">Joined</th><th className="p-4">Role</th></tr></thead><tbody className="divide-y dark:divide-slate-800">
    {isLoading ? <tr><td colSpan="5" className="p-8 text-center">Loading users...</td></tr> : isError ? <tr><td colSpan="5" className="p-8 text-center text-red-500">Unable to load users.</td></tr> : filtered.length === 0 ? <tr><td colSpan="5" className="p-8 text-center">{search ? "No users match your search." : "No users found."}</td></tr> : filtered.map(u => <tr key={u._id}><td className="p-4 font-medium">{u.username || "—"}</td><td className="p-4">{u.email}</td><td className="p-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${u.isVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{u.isVerified ? "Verified" : "Pending"}</span></td><td className="p-4">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}</td><td className="p-4"><select disabled={updateRole.isPending || !u.isVerified || u.role === "admin"} value={u.role || "user"} onChange={e => updateRole.mutate({ id: u._id, role: e.target.value })} className="rounded-lg border bg-transparent px-3 py-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700"><option value="user">user</option><option value="delivery">delivery</option><option value="admin" disabled>admin (seed only)</option></select></td></tr>)}
    </tbody></table></div>
  </section>;
}

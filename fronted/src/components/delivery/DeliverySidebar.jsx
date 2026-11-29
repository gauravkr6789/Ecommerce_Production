import { NavLink } from "react-router-dom";
import { LayoutDashboard, ClipboardList, CheckCircle2, Settings, Store, LogOut } from "lucide-react";
import { useAuth } from "../../hooks/auth/useAuth.js";

const links = [
  { to: "/delivery", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/delivery/assigned", label: "Assigned Orders", icon: ClipboardList },
  { to: "/delivery/completed", label: "Completed Orders", icon: CheckCircle2 },
  { to: "/delivery/settings", label: "Profile", icon: Settings },
];
export default function DeliverySidebar({ close = () => {} }) {
  const { logout } = useAuth();
  return <aside className="flex h-full flex-col bg-slate-950 text-white">
    <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6"><div className="rounded-xl bg-indigo-600 p-2"><Store size={21}/></div><div><p className="font-bold">Delivery Hub</p><p className="text-[10px] tracking-widest text-slate-400">PARTNER PANEL</p></div></div>
    <nav className="flex-1 space-y-2 p-4">{links.map(({to,label,icon:Icon,end}) => <NavLink key={to} to={to} end={end} onClick={close} className={({isActive})=>`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${isActive?"bg-indigo-600 text-white":"text-slate-300 hover:bg-white/10"}`}><Icon size={18}/>{label}</NavLink>)}</nav>
    <div className="space-y-2 border-t border-white/10 p-4"><NavLink to="/" className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm text-slate-300 hover:bg-white/10"><Store size={18}/>Store</NavLink><button onClick={logout} className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-left text-sm text-slate-300 hover:bg-white/10"><LogOut size={18}/>Logout</button></div>
  </aside>;
}

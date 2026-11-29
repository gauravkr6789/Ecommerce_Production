import { Menu, Moon, Sun } from "lucide-react";
import { useAuth } from "../../hooks/auth/useAuth.js";
import { useTheme } from "../../hooks/theme/usetheme.js";
export default function DeliveryNavbar({ onMenu }) {
  const { user } = useAuth();
  const { theme, toggletheme } = useTheme();
  const name = user?.username || user?.name || "Delivery Partner";
  return <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-7">
    <div className="flex items-center gap-3"><button onClick={onMenu} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"><Menu size={21}/></button><div><h1 className="font-bold text-slate-900 dark:text-white">Delivery Workspace</h1><p className="hidden text-xs text-slate-500 sm:block">Manage your assigned deliveries</p></div></div>
    <div className="flex items-center gap-3"><button onClick={toggletheme} className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Toggle theme">{theme==="dark"?<Sun size={19}/>:<Moon size={19}/>}</button><div className="flex items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-700"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">{name.charAt(0).toUpperCase()}</div><div className="hidden sm:block"><p className="text-sm font-semibold text-slate-800 dark:text-white">{name}</p><p className="text-xs text-slate-500">Delivery Partner</p></div></div></div>
  </header>;
}
 
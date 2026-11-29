import { useState } from "react";
import { Outlet } from "react-router-dom";
import DeliverySidebar from "../components/delivery/DeliverySidebar.jsx";
import DeliveryNavbar from "../components/delivery/DeliveryNavbar.jsx";

export default function DeliveryLayout() {
  const [open, setOpen] = useState(false);
  return <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
    {open && <button aria-label="Close navigation" onClick={()=>setOpen(false)} className="fixed inset-0 z-40 bg-black/50 lg:hidden"/>}
    <aside className={`fixed inset-y-0 left-0 z-50 w-64 transition-transform lg:translate-x-0 ${open?"translate-x-0":"-translate-x-full"}`}><DeliverySidebar close={()=>setOpen(false)}/></aside>
    <div className="min-h-screen lg:pl-64"><DeliveryNavbar onMenu={()=>setOpen(true)}/><main className="mx-auto max-w-[1500px] p-4 sm:p-6 lg:p-8"><Outlet/></main></div>
  </div>;
}




import {
  Menu,
  Search,
  Bell,
  ChevronDown,
  Sun,
  Moon,
} from "lucide-react";

import { useAuth } from "../../hooks/auth/useAuth.js";
import { useTheme } from "../../hooks/theme/usetheme";
import { useState } from "react";

const AdminNavbar = ({ setOpen }) => {
  const { user } = useAuth();

  // Existing ThemeContext ke according
  const { theme, toggletheme } = useTheme();
  const [search,setsearch]=useState("");
  


  const name =
    user?.username ||  "Admin User";

  const avatar =
    user?.avatar  || null;

  const initial = name.charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-gray-100 bg-white/90 px-4 shadow-sm backdrop-blur-md transition-colors dark:border-gray-800 dark:bg-gray-900/90 sm:px-7">

      {/* Left Section */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setOpen?.(true)}
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 lg:hidden"
          aria-label="Open sidebar"
        >
          <Menu size={23} />
        </button>

        <div>
          <h1 className="text-lg font-bold text-gray-900 dark:text-white">
            Admin Workspace
          </h1>

          <p className="hidden text-xs text-gray-400 dark:text-gray-500 sm:block">
            Manage your store operations
          </p>
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center gap-2 sm:gap-4">

        {/* Search */}
        <div className="hidden items-center gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-gray-800 md:flex">
          <Search size={17} className="text-gray-400" />

          <input
            placeholder="Search anything..."
            className="w-40 bg-transparent text-sm text-gray-800 outline-none placeholder:text-gray-400 dark:text-gray-100"
          />

          <span className="text-xs text-gray-400">
           
          </span>
        </div>

        {/* Notifications */}
        <button
          className="relative rounded-xl p-2 text-gray-500 transition hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          aria-label="Notifications"
        >
          <Bell size={20} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggletheme}
          className="rounded-xl border border-gray-200 bg-gray-50 p-2.5 text-gray-700 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-yellow-400 dark:hover:bg-gray-700"
          aria-label="Toggle theme"
          title={theme === "dark" ? "Light Mode" : "Dark Mode"}
        >
          {theme === "dark" ? (
            <Sun size={19} />
          ) : (
            <Moon size={19} />
          )}
        </button>

        {/* Admin Profile */}
        <div className="flex items-center gap-2 border-l border-gray-100 pl-3 dark:border-gray-700 sm:pl-5">

          {avatar ? (
            <img
              src={avatar}
              alt={name}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
              {initial}
            </div>
          )}

          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
              {name}
            </p>

            <p className="text-xs text-gray-400 dark:text-gray-500">
              Admin
            </p>
          </div>

          <ChevronDown
            size={16}
            className="hidden text-gray-400 dark:text-gray-500 sm:block"
          />
        </div>
      </div>
    </header>
  );
};

export default AdminNavbar;

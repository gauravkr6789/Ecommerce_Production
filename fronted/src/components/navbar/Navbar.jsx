import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Search, ShoppingCart, Heart, Menu, Moon, Sun, X } from "lucide-react";

import UserMenu from "../ui/UserMenu";
import { useAuth } from "../../hooks/auth/useAuth";
import { useTheme } from "../../hooks/theme/usetheme";
import { useCart } from "../../hooks/cart/useCart";
import useWishlist from "../../hooks/wishlist/useWishlist";

const Navbar = () => {
  const { user } = useAuth();

  const { data: carts } = useCart();
  const { wishlist } = useWishlist();
  const { theme, toggletheme } = useTheme();

  const [search, setSearch] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const cartCount =
    carts?.items?.reduce((count, item) => count + item.quantity, 0) || 0;

  const wishlistCount = wishlist.length;

  const handleSearch = (e) => {
    e.preventDefault();

    const searchValue = search.trim();

    if (!searchValue) return;

    navigate(`/products?search=${encodeURIComponent(searchValue)}`);
    setSearch("");
  };

  return (
    <header className="sticky top-0 z-50 bg-white dark:bg-gray-900 shadow-md transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 lg:px-8">
        {/* Left */}
        <div className="flex items-center gap-10">
          <Link to="/" className="text-2xl font-extrabold text-indigo-600">
            ShopMate
          </Link>

          <nav className="hidden lg:flex items-center gap-6">
            <NavLink
              to="/"
              className={({ isActive }) =>
                isActive
                  ? "font-semibold text-indigo-600"
                  : "text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400"
              }
            >
              Home
            </NavLink>

            <NavLink
              to="/products"
              className={({ isActive }) =>
                isActive
                  ? "font-semibold text-indigo-600"
                  : "text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400"
              }
            >
              Products
            </NavLink>

            <NavLink
              to="/categories"
              className={({ isActive }) =>
                isActive
                  ? "font-semibold text-indigo-600"
                  : "text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400"
              }
            >
              Categories
            </NavLink>
          </nav>
        </div>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex flex-1 max-w-xl mx-8"
        >
          <div className="relative w-full">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-full border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-black dark:text-white placeholder:text-gray-400 py-2 pl-11 pr-4 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-500"
            />
          </div>
        </form>

        {/* Right */}
        <div className="flex items-center gap-5">
          {/* Theme Toggle */}
          <button
            onClick={toggletheme}
            className="rounded-full p-2 hover:bg-gray-200 dark:hover:bg-gray-700 transition"
          >
            {theme === "light" ? (
              <Moon size={22} className="text-gray-700 dark:text-white" />
            ) : (
              <Sun size={22} className="text-yellow-400" />
            )}
          </button>

          {/* Wishlist */}
          {/* Wishlist */}
<Link to="/wishlist" className="relative block">
  <Heart
    size={24}
    className="text-gray-700 dark:text-gray-200 hover:text-red-500 transition"
  />

  {wishlistCount > 0 && (
    <span className="absolute -right-2 -top-2 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-red-500 text-xs text-white">
      {wishlistCount}
    </span>
  )}
</Link>

          {/* Cart */}
          <Link to="/cart" className="relative">
            <ShoppingCart
              size={24}
              className="text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
            />

            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">
                {cartCount}
              </span>
            )}
          </Link>

          {/* User */}
          {user ? (
            <div className="flex items-center gap-3">
              <UserMenu />
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-full bg-indigo-600 px-5 py-2 font-medium text-white transition hover:bg-indigo-700"
            >
              Login
            </Link>
          )}

          {/* Mobile */}
          <button onClick={() => setMobileOpen(value => !value)} aria-label={mobileOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileOpen} className="block rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800 lg:hidden">
            {mobileOpen ? <X size={25} className="text-gray-700 dark:text-gray-200" /> : <Menu size={25} className="text-gray-700 dark:text-gray-200" />}
          </button>
        </div>
      </div>
      {mobileOpen && <div className="border-t border-gray-100 bg-white px-4 py-4 shadow-lg dark:border-gray-800 dark:bg-gray-900 lg:hidden"><nav className="mx-auto flex max-w-7xl flex-col gap-1"><form onSubmit={(event) => { handleSearch(event); setMobileOpen(false); }} className="mb-2 flex gap-2"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products..." className="min-w-0 flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-indigo-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white" /><button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">Search</button></form>{[["Home","/"],["Products","/products"],["Categories","/categories"],...(user?.role === "user" ? [["My Account","/account"],["Wishlist","/wishlist"],["My Orders","/orders"]] : [])].map(([label,path])=><Link key={path} to={path} onClick={()=>setMobileOpen(false)} className="rounded-xl px-3 py-3 text-sm font-medium text-gray-700 hover:bg-indigo-50 hover:text-indigo-600 dark:text-gray-200 dark:hover:bg-gray-800">{label}</Link>)}{!user&&<Link to="/login" onClick={()=>setMobileOpen(false)} className="mt-2 rounded-xl bg-indigo-600 px-4 py-3 text-center text-sm font-semibold text-white">Sign in</Link>}</nav></div>}
    </header>
  );
};

export default Navbar;

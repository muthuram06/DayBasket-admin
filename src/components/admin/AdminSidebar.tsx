import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Truck,
  Package,
  LogOut,
  Store,
  ClipboardList,
  ExternalLink,
  CalendarDays,
  Tags,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const CUSTOMER_FRONTEND_URL =
  "https://day-basket-frontend.vercel.app";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Orders", path: "/admin/orders", icon: ShoppingBag },
  { name: "Products", path: "/admin/products", icon: Package },
  { name: "Categories", path: "/admin/categories", icon: Tags },
  { name: "Inventory", path: "/admin/inventory", icon: ClipboardList },
  { name: "Customers", path: "/admin/customers", icon: Users },
  { name: "Delivery Partners", path: "/admin/delivery-partners", icon: Truck },
  { name: "Subscriptions", path: "/admin/subscriptions", icon: CalendarDays },
];

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-[#064E3B] text-white">

      {/* BRAND */}
      <div className="border-b border-white/10 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-400 p-2.5 text-emerald-950">
            <Store size={22} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              DayBasket
            </h1>
            <p className="text-xs font-medium text-emerald-200/70">
              Admin Panel
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <div className="admin-sidebar-scroll flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-emerald-200/60">
          Management
        </p>

        <nav className="space-y-1.5">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-emerald-400 text-emerald-950 shadow-md shadow-black/10"
                      : "text-emerald-50/85 hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon size={19} strokeWidth={2} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>

        {/* CUSTOMER WEBSITE */}
        <div className="mt-8 border-t border-white/10 pt-6">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-widest text-emerald-200/60">
            Customer Website
          </p>

          <a
            href={CUSTOMER_FRONTEND_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl border border-emerald-300/20 bg-emerald-900/50 px-4 py-3 text-sm font-semibold text-white transition hover:border-emerald-300/50 hover:bg-emerald-800"
          >
            <Store size={19} />
            <span>View Store</span>
            <ExternalLink size={15} className="ml-auto" />
          </a>
        </div>
      </div>

      {/* PROFILE */}
      <div className="border-t border-white/10 bg-[#043D2F] p-5">
        <p className="truncate text-sm font-bold text-white">
          {user?.fullName || "Administrator"}
        </p>

        <p className="mb-4 truncate text-xs text-emerald-100/60">
          {user?.email}
        </p>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-200 transition hover:bg-red-500/15 hover:text-white"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
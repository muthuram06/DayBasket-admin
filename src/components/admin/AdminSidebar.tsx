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
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const CUSTOMER_FRONTEND_URL =
  "https://day-basket-frontend.vercel.app";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Orders", path: "/admin/orders", icon: ShoppingBag },
  { name: "Products", path: "/admin/products", icon: Package },
  { name: "Inventory", path: "/admin/inventory", icon: ClipboardList },
  { name: "Customers", path: "/admin/customers", icon: Users },
  {
    name: "Delivery Partners",
    path: "/admin/delivery-partners",
    icon: Truck,
  },
  {
    name: "Subscriptions",
    path: "/admin/subscriptions",
    icon: CalendarDays,
  },
];

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-800">

      {/* BRAND */}
      <div className="border-b border-slate-100 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-600 p-2.5 text-white shadow-sm">
            <Store size={22} />
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-emerald-800">
              DayBasket
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Admin Panel
            </p>
          </div>
        </div>
      </div>

      {/* NAVIGATION */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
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
                      ? "bg-emerald-50 text-emerald-700 shadow-sm"
                      : "text-slate-600 hover:bg-slate-50 hover:text-emerald-700"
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
        <div className="mt-8 border-t border-slate-100 pt-6">
          <p className="mb-4 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
            Customer Website
          </p>

          <a
            href={CUSTOMER_FRONTEND_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:border-emerald-200 hover:bg-emerald-100"
          >
            <Store size={19} />
            <span>View Store</span>
            <ExternalLink size={15} className="ml-auto" />
          </a>
        </div>
      </div>

      {/* USER PROFILE AND LOGOUT */}
      <div className="border-t border-slate-100 bg-white p-5">
        <p className="truncate text-sm font-bold text-slate-800">
          {user?.fullName || "Administrator"}
        </p>

        <p className="mb-4 truncate text-xs text-slate-500">
          {user?.email}
        </p>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
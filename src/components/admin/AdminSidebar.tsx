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
];

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/admin/login");
  };

  return (
    <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-slate-950 text-white">
      {/* Brand */}
      <div className="border-b border-slate-800 px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-500 p-2">
            <Store size={22} />
          </div>

          <div>
            <h1 className="text-xl font-bold">DayBasket</h1>
            <p className="text-xs text-slate-400">Admin Panel</p>
          </div>
        </div>
      </div>

      {/* Admin Navigation */}
      <div className="px-5 py-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
          Management
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? "bg-emerald-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Customer Store Link */}
      <div className="px-5 pb-5">
        <div className="border-t border-slate-800 pt-5">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Customer Website
          </p>

          <a
            href={CUSTOMER_FRONTEND_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-lg border border-emerald-700/50 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20 hover:text-white"
          >
            <Store size={19} />
            <span>View Store</span>
            <ExternalLink size={15} className="ml-auto" />
          </a>
        </div>
      </div>

      {/* Admin Profile and Logout */}
      <div className="mt-auto border-t border-slate-800 p-5">
        <p className="truncate text-sm font-semibold">
          {user?.fullName || "Administrator"}
        </p>

        <p className="mb-4 truncate text-xs text-slate-400">
          {user?.email}
        </p>

        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm text-red-300 transition hover:bg-red-500/10"
        >
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
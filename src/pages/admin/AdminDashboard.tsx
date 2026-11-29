import { Link } from "react-router-dom";
import { ShoppingBag, Package, Users, Truck } from "lucide-react";

const sections = [
  { title: "Orders", description: "View and manage customer orders.", path: "/admin/orders", icon: ShoppingBag },
  { title: "Products", description: "Manage grocery products and stock.", path: "/admin/products", icon: Package },
  { title: "Customers", description: "View registered customers.", path: "/admin/customers", icon: Users },
  { title: "Delivery Partners", description: "Manage delivery partners.", path: "/admin/delivery-partners", icon: Truck },
];

const AdminDashboard = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="mt-2 text-slate-500">Welcome to DayBasket Administration.</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.path}
              to={section.path}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="mb-4 inline-flex rounded-lg bg-emerald-50 p-3 text-emerald-700">
                <Icon size={24} />
              </div>
              <h2 className="font-semibold text-slate-900">{section.title}</h2>
              <p className="mt-2 text-sm text-slate-500">{section.description}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default AdminDashboard;
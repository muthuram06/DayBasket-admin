import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  ShoppingBag,
  Package,
  Users,
  Truck,
  IndianRupee,
  AlertTriangle,
  RefreshCw,
  XCircle,
  ArrowRight,
  Loader2,
  LayoutDashboard,
} from "lucide-react";

import {
  getAdminOrders,
  getAdminProducts,
  getAdminCustomers,
  getAdminDeliveryPartners,
} from "../../services/adminService";

import type {
  AdminOrder,
  AdminProduct,
  AdminCustomer,
  AdminDeliveryPartner,
} from "../../services/adminService";

type MetricState<T> = {
  data: T | null;
  loading: boolean;
  error: boolean;
};

const LOW_STOCK_LIMIT = 5;

const AdminDashboard = () => {
  const [orders, setOrders] = useState<MetricState<AdminOrder[]>>({
    data: null,
    loading: true,
    error: false,
  });

  const [products, setProducts] = useState<MetricState<AdminProduct[]>>({
    data: null,
    loading: true,
    error: false,
  });

  const [customers, setCustomers] = useState<MetricState<AdminCustomer[]>>({
    data: null,
    loading: true,
    error: false,
  });

  const [partners, setPartners] = useState<
    MetricState<AdminDeliveryPartner[]>
  >({
    data: null,
    loading: true,
    error: false,
  });

  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadDashboard = async () => {
    setOrders((previous) => ({ ...previous, loading: true }));
    setProducts((previous) => ({ ...previous, loading: true }));
    setCustomers((previous) => ({ ...previous, loading: true }));
    setPartners((previous) => ({ ...previous, loading: true }));

    const results = await Promise.allSettled([
      getAdminOrders(),
      getAdminProducts(),
      getAdminCustomers(),
      getAdminDeliveryPartners(),
    ]);

    const [orderResult, productResult, customerResult, partnerResult] =
      results;

    if (orderResult.status === "fulfilled") {
      setOrders({
        data: orderResult.value,
        loading: false,
        error: false,
      });
    } else {
      console.error("Dashboard orders API failed:", orderResult.reason);
      setOrders({ data: null, loading: false, error: true });
    }

    if (productResult.status === "fulfilled") {
      setProducts({
        data: productResult.value,
        loading: false,
        error: false,
      });
    } else {
      console.error("Dashboard products API failed:", productResult.reason);
      setProducts({ data: null, loading: false, error: true });
    }

    if (customerResult.status === "fulfilled") {
      setCustomers({
        data: customerResult.value,
        loading: false,
        error: false,
      });
    } else {
      console.error("Dashboard customers API failed:", customerResult.reason);
      setCustomers({ data: null, loading: false, error: true });
    }

    if (partnerResult.status === "fulfilled") {
      setPartners({
        data: partnerResult.value,
        loading: false,
        error: false,
      });
    } else {
      console.error("Dashboard delivery partners API failed:", partnerResult.reason);
      setPartners({ data: null, loading: false, error: true });
    }

    setLastUpdated(new Date());
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const orderList = orders.data ?? [];
  const productList = products.data ?? [];
  const customerList = customers.data ?? [];
  const partnerList = partners.data ?? [];

  const totalOrders = orderList.length;

  // Revenue includes only orders whose payment status is PAID.
  const collectedRevenue = orderList
    .filter(
      (order) =>
        order.paymentStatus?.toUpperCase() === "PAID" &&
        order.status?.toUpperCase() !== "CANCELLED"
    )
    .reduce((total, order) => total + (order.totalAmount || 0), 0);

  const activePartners = partnerList.filter(
    (partner) => partner.active
  ).length;

  const lowStockProducts = productList.filter(
    (product) =>
      product.isActive && product.stockQuantity > 0 &&
      product.stockQuantity <= LOW_STOCK_LIMIT
  );

  const outOfStockProducts = productList.filter(
    (product) => product.isActive && product.stockQuantity <= 0
  );

  const orderStatuses = useMemo(() => {
    const statuses = [
      { name: "Placed", key: "PLACED", color: "bg-blue-500" },
      { name: "Confirmed", key: "CONFIRMED", color: "bg-indigo-500" },
      { name: "Processing", key: "PROCESSING", color: "bg-amber-500" },
      { name: "Out for delivery", key: "OUT_FOR_DELIVERY", color: "bg-purple-500" },
      { name: "Delivered", key: "DELIVERED", color: "bg-emerald-500" },
      { name: "Cancelled", key: "CANCELLED", color: "bg-red-500" },
    ];

    return statuses.map((status) => ({
      ...status,
      count: orderList.filter(
        (order) => order.status?.toUpperCase() === status.key
      ).length,
    }));
  }, [orderList]);

  const recentOrders = useMemo(() => {
    return [...orderList]
      .sort(
        (a, b) =>
          new Date(b.orderedAt).getTime() -
          new Date(a.orderedAt).getTime()
      )
      .slice(0, 5);
  }, [orderList]);

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);

  const formatDate = (value: string) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatLastUpdated = () => {
    if (!lastUpdated) return "";

    return lastUpdated.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-7">
      {/* Dashboard heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <LayoutDashboard size={17} />
            DayBasket Administration
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Monitor your store, orders, customers and delivery operations.
          </p>

          {lastUpdated && (
            <p className="mt-2 text-xs text-slate-400">
              Last updated at {formatLastUpdated()}
            </p>
          )}
        </div>

        <button
          onClick={loadDashboard}
          disabled={
            orders.loading ||
            products.loading ||
            customers.loading ||
            partners.loading
          }
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={
              orders.loading ||
              products.loading ||
              customers.loading ||
              partners.loading
                ? "animate-spin"
                : ""
            }
          />
          Refresh Dashboard
        </button>
      </div>

      {/* Main metric cards */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Orders"
          value={totalOrders}
          loading={orders.loading}
          error={orders.error}
          icon={<ShoppingBag size={21} />}
          color="blue"
          description="All recorded orders"
          link="/admin/orders"
        />

        <MetricCard
          title="Collected Revenue"
          value={formatCurrency(collectedRevenue)}
          loading={orders.loading}
          error={orders.error}
          icon={<IndianRupee size={21} />}
          color="green"
          description="Orders marked as paid"
          link="/admin/orders"
        />

        <MetricCard
          title="Total Customers"
          value={customerList.length}
          loading={customers.loading}
          error={customers.error}
          icon={<Users size={21} />}
          color="purple"
          description="Registered customers"
          link="/admin/customers"
        />

        <MetricCard
          title="Active Delivery Partners"
          value={activePartners}
          loading={partners.loading}
          error={partners.error}
          icon={<Truck size={21} />}
          color="orange"
          description={`${partnerList.length} total partners`}
          link="/admin/delivery-partners"
        />
      </div>

      {/* Operational overview */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* Order status */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Order Overview
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Breakdown of orders by current status.
              </p>
            </div>

            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View Orders <ArrowRight size={15} />
            </Link>
          </div>

          {orders.loading ? (
            <LoadingState />
          ) : orders.error ? (
            <ErrorState message="Unable to load order statistics." />
          ) : (
            <div className="mt-6 space-y-5">
              {orderStatuses.map((status) => {
                const percentage =
                  totalOrders > 0
                    ? (status.count / totalOrders) * 100
                    : 0;

                return (
                  <div key={status.key}>
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">
                        {status.name}
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900">
                        {status.count}
                      </span>
                    </div>

                    <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${status.color}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Inventory alerts */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-900">
                Inventory Alerts
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Products requiring attention.
              </p>
            </div>

            <div className="rounded-lg bg-amber-50 p-2.5 text-amber-600">
              <AlertTriangle size={21} />
            </div>
          </div>

          {products.loading ? (
            <LoadingState />
          ) : products.error ? (
            <ErrorState message="Unable to load inventory." />
          ) : (
            <>
              <div className="mt-6 space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-red-50 p-4">
                  <div className="flex items-center gap-3">
                    <XCircle className="text-red-600" size={22} />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Out of Stock
                      </p>
                      <p className="text-xs text-slate-500">
                        No available units
                      </p>
                    </div>
                  </div>

                  <span className="text-2xl font-bold text-red-600">
                    {outOfStockProducts.length}
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-amber-50 p-4">
                  <div className="flex items-center gap-3">
                    <AlertTriangle className="text-amber-600" size={22} />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">
                        Low Stock
                      </p>
                      <p className="text-xs text-slate-500">
                        1 to {LOW_STOCK_LIMIT} units
                      </p>
                    </div>
                  </div>

                  <span className="text-2xl font-bold text-amber-600">
                    {lowStockProducts.length}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">
                    Total active products
                  </span>
                  <span className="font-bold text-slate-900">
                    {productList.filter((p) => p.isActive).length}
                  </span>
                </div>
              </div>

              <Link
                to="/admin/inventory"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Manage Inventory <ArrowRight size={16} />
              </Link>
            </>
          )}
        </section>
      </div>

      {/* Recent orders */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold text-slate-900">
              Recent Orders
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Latest five orders placed by customers.
            </p>
          </div>

          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View All Orders <ArrowRight size={15} />
          </Link>
        </div>

        {orders.loading ? (
          <LoadingState />
        ) : orders.error ? (
          <ErrorState message="Unable to load recent orders." />
        ) : recentOrders.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <ShoppingBag
              size={34}
              className="mx-auto mb-3 text-slate-300"
            />
            <p className="font-medium text-slate-700">
              No orders available
            </p>
            <p className="mt-1 text-sm text-slate-500">
              New customer orders will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {recentOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {order.orderNumber || `#${order.orderId}`}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {order.customerName}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {order.customerEmail}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-500">
                      {formatDate(order.orderedAt)}
                    </td>

                    <td className="px-5 py-4 font-semibold text-slate-800">
                      {formatCurrency(order.totalAmount || 0)}
                    </td>

                    <td className="px-5 py-4">
                      <span className="text-xs font-medium text-slate-600">
                        {order.paymentStatus || "PENDING"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <OrderStatus status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick navigation */}
      <section>
        <div className="mb-4">
          <h2 className="font-semibold text-slate-900">
            Quick Access
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Navigate to important administration modules.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <QuickLink
            title="Manage Orders"
            description="Review orders and assign delivery partners."
            path="/admin/orders"
            icon={<ShoppingBag size={21} />}
          />

          <QuickLink
            title="Manage Products"
            description="Add, edit and organize grocery products."
            path="/admin/products"
            icon={<Package size={21} />}
          />

          <QuickLink
            title="Manage Customers"
            description="View customer accounts and profiles."
            path="/admin/customers"
            icon={<Users size={21} />}
          />

          <QuickLink
            title="Delivery Partners"
            description="Manage your delivery team."
            path="/admin/delivery-partners"
            icon={<Truck size={21} />}
          />
        </div>
      </section>
    </div>
  );
};

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

interface MetricCardProps {
  title: string;
  value: string | number;
  loading: boolean;
  error: boolean;
  icon: ReactNode;
  color: "blue" | "green" | "purple" | "orange";
  description: string;
  link: string;
}

const MetricCard = ({
  title,
  value,
  loading,
  error,
  icon,
  color,
  description,
  link,
}: MetricCardProps) => {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    purple: "bg-purple-50 text-purple-600",
    orange: "bg-orange-50 text-orange-600",
  };

  return (
    <Link
      to={link}
      className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-lg p-2.5 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <div className="mt-5">
        {loading ? (
          <Loader2
            size={25}
            className="animate-spin text-slate-400"
          />
        ) : error ? (
          <p className="text-lg font-semibold text-slate-400">
            Unavailable
          </p>
        ) : (
          <p className="text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-xs text-slate-500">{description}</p>
        <ArrowRight
          size={16}
          className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-emerald-600"
        />
      </div>
    </Link>
  );
};

const LoadingState = () => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
    <Loader2 size={18} className="animate-spin" />
    Loading data...
  </div>
);

const ErrorState = ({ message }: { message: string }) => (
  <div className="flex items-center justify-center gap-2 py-10 text-sm text-red-600">
    <AlertTriangle size={18} />
    {message}
  </div>
);

const OrderStatus = ({ status }: { status: string }) => {
  const normalized = status?.toUpperCase() || "UNKNOWN";

  const styles: Record<string, string> = {
    PLACED: "bg-blue-50 text-blue-700",
    CONFIRMED: "bg-indigo-50 text-indigo-700",
    PROCESSING: "bg-amber-50 text-amber-700",
    OUT_FOR_DELIVERY: "bg-purple-50 text-purple-700",
    DELIVERED: "bg-emerald-50 text-emerald-700",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[normalized] || "bg-slate-100 text-slate-600"
      }`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
};

interface QuickLinkProps {
  title: string;
  description: string;
  path: string;
  icon: ReactNode;
}

const QuickLink = ({
  title,
  description,
  path,
  icon,
}: QuickLinkProps) => (
  <Link
    to={path}
    className="group flex items-start gap-4 rounded-xl border border-slate-200 bg-white p-5 transition hover:border-emerald-200 hover:shadow-md"
  >
    <div className="rounded-lg bg-emerald-50 p-3 text-emerald-700">
      {icon}
    </div>

    <div className="min-w-0 flex-1">
      <h3 className="font-semibold text-slate-800">{title}</h3>
      <p className="mt-1 text-sm leading-5 text-slate-500">
        {description}
      </p>
      <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
        Open module
        <ArrowRight
          size={14}
          className="transition group-hover:translate-x-1"
        />
      </span>
    </div>
  </Link>
);

export default AdminDashboard;
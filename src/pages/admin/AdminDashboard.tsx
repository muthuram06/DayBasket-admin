import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Boxes,
  CalendarDays,
  CheckCircle2,
  Clock3,
  IndianRupee,
  LayoutDashboard,
  Package,
  RefreshCw,
  ShoppingBag,
  Truck,
  Users,
  XCircle,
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

const LOW_STOCK_LIMIT = 5;

type MetricState<T> = {
  data: T | null;
  loading: boolean;
  error: boolean;
};

const initialMetric = <T,>(): MetricState<T> => ({
  data: null,
  loading: true,
  error: false,
});

const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (value?: string | null): string => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeStatus = (status?: string | null): string => {
  return status?.trim().toUpperCase() || "UNKNOWN";
};

const AdminDashboard = () => {
  const [orders, setOrders] =
    useState<MetricState<AdminOrder[]>>(initialMetric());

  const [products, setProducts] =
    useState<MetricState<AdminProduct[]>>(initialMetric());

  const [customers, setCustomers] =
    useState<MetricState<AdminCustomer[]>>(initialMetric());

  const [partners, setPartners] =
    useState<MetricState<AdminDeliveryPartner[]>>(initialMetric());

  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshError, setRefreshError] = useState("");

  // =====================================================
  // LOAD DASHBOARD DATA
  // =====================================================

  const loadDashboard = useCallback(async () => {
    setRefreshing(true);
    setRefreshError("");

    setOrders((previous) => ({
      ...previous,
      loading: true,
    }));

    setProducts((previous) => ({
      ...previous,
      loading: true,
    }));

    setCustomers((previous) => ({
      ...previous,
      loading: true,
    }));

    setPartners((previous) => ({
      ...previous,
      loading: true,
    }));

    try {
      const results = await Promise.allSettled([
        getAdminOrders(),
        getAdminProducts(),
        getAdminCustomers(),
        getAdminDeliveryPartners(),
      ]);

      const [
        orderResult,
        productResult,
        customerResult,
        partnerResult,
      ] = results;

      if (orderResult.status === "fulfilled") {
        setOrders({
          data: orderResult.value,
          loading: false,
          error: false,
        });
      } else {
        console.error("Orders API failed:", orderResult.reason);

        setOrders((previous) => ({
          ...previous,
          loading: false,
          error: true,
        }));
      }

      if (productResult.status === "fulfilled") {
        setProducts({
          data: productResult.value,
          loading: false,
          error: false,
        });
      } else {
        console.error("Products API failed:", productResult.reason);

        setProducts((previous) => ({
          ...previous,
          loading: false,
          error: true,
        }));
      }

      if (customerResult.status === "fulfilled") {
        setCustomers({
          data: customerResult.value,
          loading: false,
          error: false,
        });
      } else {
        console.error("Customers API failed:", customerResult.reason);

        setCustomers((previous) => ({
          ...previous,
          loading: false,
          error: true,
        }));
      }

      if (partnerResult.status === "fulfilled") {
        setPartners({
          data: partnerResult.value,
          loading: false,
          error: false,
        });
      } else {
        console.error(
          "Delivery partners API failed:",
          partnerResult.reason
        );

        setPartners((previous) => ({
          ...previous,
          loading: false,
          error: true,
        }));
      }

      if (results.every((result) => result.status === "rejected")) {
        setRefreshError(
          "Dashboard data could not be loaded. Please try again."
        );
      } else {
        setLastUpdated(new Date());
      }
    } catch (error) {
      console.error("Dashboard loading failed:", error);

      setRefreshError("Unable to load dashboard information.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  // =====================================================
  // PREPARE DASHBOARD DATA
  // =====================================================

  const orderList = orders.data ?? [];
  const productList = products.data ?? [];
  const customerList = customers.data ?? [];
  const partnerList = partners.data ?? [];

  const activeProducts = productList.filter(
    (product) => product.isActive
  );

  const activePartners = partnerList.filter(
    (partner) => partner.active
  );

  const collectedRevenue = orderList
    .filter(
      (order) =>
        normalizeStatus(order.paymentStatus) === "PAID" &&
        normalizeStatus(order.status) !== "CANCELLED"
    )
    .reduce(
      (total, order) =>
        total + Number(order.totalAmount || 0),
      0
    );

  const pendingOrders = orderList.filter((order) =>
    ["PLACED", "CONFIRMED", "PROCESSING"].includes(
      normalizeStatus(order.status)
    )
  );

  const deliveredOrders = orderList.filter(
    (order) =>
      normalizeStatus(order.status) === "DELIVERED"
  );

  const lowStockProducts = activeProducts.filter(
    (product) =>
      product.stockQuantity > 0 &&
      product.stockQuantity <= LOW_STOCK_LIMIT
  );

  const outOfStockProducts = activeProducts.filter(
    (product) => product.stockQuantity <= 0
  );

  const recentOrders = useMemo(() => {
    return [...orderList]
      .sort(
        (a, b) =>
          new Date(b.orderedAt).getTime() -
          new Date(a.orderedAt).getTime()
      )
      .slice(0, 6);
  }, [orderList]);

  const orderStatuses = useMemo(() => {
    const definitions = [
      {
        name: "Placed",
        key: "PLACED",
        color: "bg-blue-500",
      },
      {
        name: "Confirmed",
        key: "CONFIRMED",
        color: "bg-indigo-500",
      },
      {
        name: "Processing",
        key: "PROCESSING",
        color: "bg-amber-500",
      },
      {
        name: "Out for delivery",
        key: "OUT_FOR_DELIVERY",
        color: "bg-violet-500",
      },
      {
        name: "Delivered",
        key: "DELIVERED",
        color: "bg-emerald-500",
      },
      {
        name: "Cancelled",
        key: "CANCELLED",
        color: "bg-red-500",
      },
    ];

    return definitions.map((status) => ({
      ...status,
      count: orderList.filter(
        (order) =>
          normalizeStatus(order.status) === status.key
      ).length,
    }));
  }, [orderList]);

  const updatedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div className="space-y-7 pb-8">

      {/* Dashboard Header */}

      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#064E3B] via-[#087653] to-[#059669] px-6 py-7 text-white shadow-lg sm:px-8 sm:py-9">

        <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

        <div className="pointer-events-none absolute -bottom-28 right-24 h-64 w-64 rounded-full border border-white/10" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">

          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-50">
              <Activity size={14} />
              DAYBASKET BUSINESS OVERVIEW
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Dashboard
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-emerald-50/80">
              Monitor your store performance, orders,
              inventory and delivery operations from one place.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-emerald-50/80">

              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} />

                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>

              {lastUpdated && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-emerald-200" />
                  Updated at {updatedTime}
                </span>
              )}

            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadDashboard()}
            disabled={refreshing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white px-5 py-3 text-sm font-bold text-emerald-900 shadow-sm transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />

            {refreshing ? "Refreshing..." : "Refresh Dashboard"}
          </button>

        </div>
      </section>

      {/* Refresh Error */}

      {refreshError && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={19} />
          {refreshError}
        </div>
      )}

      {/* Business Overview */}

      <section>
        <SectionHeading
          title="Business Overview"
          subtitle="Your store's key operational numbers."
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <MetricCard
            title="Total Orders"
            value={orderList.length}
            loading={orders.loading}
            error={orders.error}
            description={`${pendingOrders.length} orders awaiting completion`}
            icon={<ShoppingBag size={21} />}
            tone="blue"
            link="/admin/orders"
          />

          <MetricCard
            title="Collected Revenue"
            value={formatCurrency(collectedRevenue)}
            loading={orders.loading}
            error={orders.error}
            description="Successfully paid, non-cancelled orders"
            icon={<IndianRupee size={21} />}
            tone="green"
            link="/admin/orders"
          />

          <MetricCard
            title="Total Customers"
            value={customerList.length}
            loading={customers.loading}
            error={customers.error}
            description="Registered customer accounts"
            icon={<Users size={21} />}
            tone="purple"
            link="/admin/customers"
          />

          <MetricCard
            title="Active Delivery Partners"
            value={activePartners.length}
            loading={partners.loading}
            error={partners.error}
            description={`${partnerList.length} registered partners`}
            icon={<Truck size={21} />}
            tone="orange"
            link="/admin/delivery-partners"
          />

        </div>
      </section>

      {/* Operational Overview */}

      <section>
        <SectionHeading
          title="Operational Overview"
          subtitle="Understand current order and inventory activity."
        />

        <div className="mt-4 grid gap-5 xl:grid-cols-5">

          {/* Order Distribution */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-3">

            <div className="flex items-start justify-between gap-3">

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Order Status Distribution
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Current status of all recorded orders.
                </p>
              </div>

              <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                <ShoppingBag size={20} />
              </div>

            </div>

            {orders.loading ? (
              <LoadingState />
            ) : orders.error ? (
              <ErrorState message="Unable to load order statistics." />
            ) : orderList.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag size={25} />}
                title="No orders yet"
                description="Customer orders will appear here."
              />
            ) : (
              <>
                <div className="mt-7 flex flex-wrap items-end justify-between gap-4">

                  <div>
                    <p className="text-3xl font-bold tracking-tight text-slate-900">
                      {orderList.length}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      Total recorded orders
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-emerald-700">
                      {deliveredOrders.length} delivered
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {pendingOrders.length} pending / processing
                    </p>
                  </div>

                </div>

                <div className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-100">

                  {orderStatuses.map((status) =>
                    status.count > 0 ? (
                      <div
                        key={status.key}
                        className={status.color}
                        style={{
                          width: `${
                            (status.count / orderList.length) * 100
                          }%`,
                        }}
                        title={`${status.name}: ${status.count}`}
                      />
                    ) : null
                  )}

                </div>

                <div className="mt-6 grid gap-x-5 gap-y-4 sm:grid-cols-2">

                  {orderStatuses.map((status) => (
                    <div
                      key={status.key}
                      className="flex items-center justify-between gap-3"
                    >

                      <div className="flex min-w-0 items-center gap-2">

                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${status.color}`}
                        />

                        <span className="truncate text-sm text-slate-600">
                          {status.name}
                        </span>

                      </div>

                      <span className="text-sm font-bold tabular-nums text-slate-900">
                        {status.count}
                      </span>

                    </div>
                  ))}

                </div>
              </>
            )}

          </div>

          {/* Inventory Health */}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">

            <div className="flex items-start justify-between">

              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Inventory Health
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Products requiring attention.
                </p>
              </div>

              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600">
                <Boxes size={20} />
              </div>

            </div>

            {products.loading ? (
              <LoadingState />
            ) : products.error ? (
              <ErrorState message="Unable to load inventory information." />
            ) : (
              <>
                <div className="mt-6 space-y-3">

                  <InventoryAlert
                    title="Out of Stock"
                    description="Products with zero available stock"
                    count={outOfStockProducts.length}
                    tone="red"
                    icon={<XCircle size={20} />}
                  />

                  <InventoryAlert
                    title="Low Stock"
                    description={`Between 1 and ${LOW_STOCK_LIMIT} units`}
                    count={lowStockProducts.length}
                    tone="amber"
                    icon={<AlertTriangle size={20} />}
                  />

                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">

                  <span className="text-sm text-slate-500">
                    Active products
                  </span>

                  <span className="text-lg font-bold text-slate-900">
                    {activeProducts.length}
                  </span>

                </div>

                <Link
                  to="/admin/inventory"
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100"
                >
                  Manage Inventory
                  <ArrowRight size={16} />
                </Link>
              </>
            )}

          </div>
        </div>
      </section>

      {/* Recent Orders */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">

          <div>
            <h2 className="text-base font-bold text-slate-900">
              Recent Orders
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Latest six orders received by your store.
            </p>
          </div>

          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700 hover:text-emerald-900"
          >
            View All Orders
            <ArrowRight size={16} />
          </Link>

        </div>

        {orders.loading ? (
          <LoadingState />
        ) : orders.error ? (
          <ErrorState message="Unable to load recent orders." />
        ) : recentOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={26} />}
            title="No orders available"
            description="New customer orders will appear here."
          />
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full min-w-[800px] text-left">

              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">

                <tr>
                  <th className="px-6 py-4">Order ID</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4">Order Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Payment</th>
                  <th className="px-6 py-4">Order Status</th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {recentOrders.map((order) => (
                  <tr
                    key={order.orderId}
                    className="transition hover:bg-slate-50/80"
                  >

                    <td className="px-6 py-4">

                      <Link
                        to="/admin/orders"
                        className="font-bold text-emerald-700 hover:underline"
                      >
                        {order.orderNumber || `#${order.orderId}`}
                      </Link>

                    </td>

                    <td className="px-6 py-4">

                      <p className="text-sm font-semibold text-slate-800">
                        {order.customerName || "Customer"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {order.customerEmail || "—"}
                      </p>

                    </td>

                    <td className="px-6 py-4 text-sm text-slate-500">
                      {formatDate(order.orderedAt)}
                    </td>

                    <td className="px-6 py-4 text-sm font-bold text-slate-900">
                      {formatCurrency(Number(order.totalAmount || 0))}
                    </td>

                    <td className="px-6 py-4">
                      <PaymentStatus status={order.paymentStatus} />
                    </td>

                    <td className="px-6 py-4">
                      <OrderStatus status={order.status} />
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>
          </div>
        )}

      </section>

      {/* Quick Access */}

      <section>

        <SectionHeading
          title="Quick Access"
          subtitle="Jump directly to your important management areas."
        />

        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <QuickLink
            title="Orders"
            description="Review customer orders and delivery assignments."
            path="/admin/orders"
            icon={<ShoppingBag size={21} />}
          />

          <QuickLink
            title="Products"
            description="Manage grocery products, prices and availability."
            path="/admin/products"
            icon={<Package size={21} />}
          />

          <QuickLink
            title="Customers"
            description="View customer profiles and account information."
            path="/admin/customers"
            icon={<Users size={21} />}
          />

          <QuickLink
            title="Delivery Partners"
            description="Manage your delivery team and operations."
            path="/admin/delivery-partners"
            icon={<Truck size={21} />}
          />

          <QuickLink
            title="Inventory"
            description="Monitor stock and record inventory adjustments."
            path="/admin/inventory"
            icon={<Boxes size={21} />}
          />

          <QuickLink
            title="Categories"
            description="Organize your store's product categories."
            path="/admin/categories"
            icon={<LayoutDashboard size={21} />}
          />

          <QuickLink
            title="Subscriptions"
            description="Manage recurring customer subscriptions."
            path="/admin/subscriptions"
            icon={<CalendarDays size={21} />}
          />

        </div>
      </section>

      {/* Footer */}

      <div className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center">

        <span>DayBasket Admin Dashboard</span>

        <span>
          {lastUpdated
            ? `Last successful update: ${updatedTime}`
            : "Waiting for dashboard data"}
        </span>

      </div>

    </div>
  );
};

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

const SectionHeading = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) => {
  return (
    <div>
      <h2 className="text-lg font-bold tracking-tight text-slate-900">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        {subtitle}
      </p>
    </div>
  );
};

// =====================================================
// METRIC CARD
// =====================================================

interface MetricCardProps {
  title: string;
  value: string | number;
  loading: boolean;
  error: boolean;
  description: string;
  icon: ReactNode;
  tone: "blue" | "green" | "purple" | "orange";
  link: string;
}

const MetricCard = ({
  title,
  value,
  loading,
  error,
  description,
  icon,
  tone,
  link,
}: MetricCardProps) => {
  const themes = {
    blue: {
      icon: "bg-blue-50 text-blue-700",
      accent: "group-hover:border-blue-200",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-700",
      accent: "group-hover:border-emerald-200",
    },
    purple: {
      icon: "bg-violet-50 text-violet-700",
      accent: "group-hover:border-violet-200",
    },
    orange: {
      icon: "bg-orange-50 text-orange-700",
      accent: "group-hover:border-orange-200",
    },
  };

  return (
    <Link
      to={link}
      className={`group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${themes[tone].accent}`}
    >
      <div className="flex items-start justify-between">

        <div>
          <p className="text-sm font-semibold text-slate-500">
            {title}
          </p>

          <div className="mt-4 min-h-9">

            {loading ? (
              <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-100" />
            ) : error ? (
              <p className="text-sm font-semibold text-red-500">
                Unavailable
              </p>
            ) : (
              <p className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {value}
              </p>
            )}

          </div>
        </div>

        <div className={`rounded-xl p-3 ${themes[tone].icon}`}>
          {icon}
        </div>

      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">

        <p className="text-xs leading-5 text-slate-500">
          {description}
        </p>

        <ArrowUpRight
          size={17}
          className="shrink-0 text-slate-300 transition group-hover:text-emerald-700"
        />

      </div>
    </Link>
  );
};

// =====================================================
// INVENTORY ALERT
// =====================================================

const InventoryAlert = ({
  title,
  description,
  count,
  tone,
  icon,
}: {
  title: string;
  description: string;
  count: number;
  tone: "red" | "amber";
  icon: ReactNode;
}) => {
  const styles =
    tone === "red"
      ? "bg-red-50 text-red-700"
      : "bg-amber-50 text-amber-700";

  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-xl p-4 ${styles}`}
    >
      <div className="flex min-w-0 items-center gap-3">

        <div className="shrink-0">
          {icon}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-bold">
            {title}
          </p>

          <p className="mt-1 text-xs opacity-75">
            {description}
          </p>
        </div>

      </div>

      <span className="text-2xl font-extrabold tabular-nums">
        {count}
      </span>
    </div>
  );
};

// =====================================================
// ORDER STATUS
// =====================================================

const OrderStatus = ({
  status,
}: {
  status?: string | null;
}) => {
  const normalized = normalizeStatus(status);

  const styles: Record<string, string> = {
    PLACED: "bg-blue-50 text-blue-700 ring-blue-100",
    CONFIRMED: "bg-indigo-50 text-indigo-700 ring-indigo-100",
    PROCESSING: "bg-amber-50 text-amber-700 ring-amber-100",
    OUT_FOR_DELIVERY: "bg-violet-50 text-violet-700 ring-violet-100",
    DELIVERED: "bg-emerald-50 text-emerald-700 ring-emerald-100",
    CANCELLED: "bg-red-50 text-red-700 ring-red-100",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
        styles[normalized] ||
        "bg-slate-100 text-slate-600 ring-slate-200"
      }`}
    >
      {normalized.replace(/_/g, " ")}
    </span>
  );
};

// =====================================================
// PAYMENT STATUS
// =====================================================

const PaymentStatus = ({
  status,
}: {
  status?: string | null;
}) => {
  const normalized = normalizeStatus(status);
  const paid = normalized === "PAID";
  const failed = normalized === "FAILED";

  const styles = paid
    ? "bg-emerald-50 text-emerald-700"
    : failed
      ? "bg-red-50 text-red-700"
      : "bg-amber-50 text-amber-700";

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold ${styles}`}
    >
      {paid ? (
        <CheckCircle2 size={13} />
      ) : failed ? (
        <XCircle size={13} />
      ) : (
        <Clock3 size={13} />
      )}

      {normalized.replace(/_/g, " ")}
    </span>
  );
};

// =====================================================
// LOADING STATE
// =====================================================

const LoadingState = () => {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
      <RefreshCw size={17} className="animate-spin" />
      Loading information...
    </div>
  );
};

// =====================================================
// ERROR STATE
// =====================================================

const ErrorState = ({
  message,
}: {
  message: string;
}) => {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-red-600">
      <AlertTriangle size={18} />
      {message}
    </div>
  );
};

// =====================================================
// EMPTY STATE
// =====================================================

const EmptyState = ({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) => {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-12 text-center">

      <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400">
        {icon}
      </div>

      <p className="font-bold text-slate-800">
        {title}
      </p>

      <p className="mt-1 text-sm text-slate-500">
        {description}
      </p>

    </div>
  );
};

// =====================================================
// QUICK LINK
// =====================================================

const QuickLink = ({
  title,
  description,
  path,
  icon,
}: {
  title: string;
  description: string;
  path: string;
  icon: ReactNode;
}) => {
  return (
    <Link
      to={path}
      className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
    >
      <div className="shrink-0 rounded-xl bg-emerald-50 p-3 text-emerald-700 transition group-hover:bg-emerald-100">
        {icon}
      </div>

      <div className="min-w-0 flex-1">

        <h3 className="font-bold text-slate-900">
          {title}
        </h3>

        <p className="mt-1 text-sm leading-5 text-slate-500">
          {description}
        </p>

        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
          Open module

          <ArrowRight
            size={14}
            className="transition group-hover:translate-x-1"
          />
        </span>

      </div>
    </Link>
  );
};

export default AdminDashboard;
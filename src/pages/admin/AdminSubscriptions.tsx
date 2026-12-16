import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  Users,
  XCircle,
} from "lucide-react";

import api from "../../services/api";

type Subscription = {
  id: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  scheduleType: string;
  status: string;
  startDate: string;
  endDate: string;
  deliveryAddress: string;
  createdAt: string;
};

type Delivery = {
  id: number;
  subscriptionId: number;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  productName: string;
  quantity: number;
  deliveryDate: string;
  status: string;
  orderId: number | string;
  failureReason: string;
};

type Tab = "subscriptions" | "deliveries";

const formatDate = (value: string) => {
  if (!value) return "—";

  const date = new Date(`${value.substring(0, 10)}T00:00:00`);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const statusClass = (status: string) => {
  switch (status?.toUpperCase()) {
    case "ACTIVE":
    case "GENERATED":
      return "bg-emerald-100 text-emerald-700";

    case "PAUSED":
    case "SCHEDULED":
      return "bg-amber-100 text-amber-700";

    case "CANCELLED":
    case "SKIPPED":
      return "bg-slate-100 text-slate-600";

    case "FAILED":
      return "bg-red-100 text-red-700";

    default:
      return "bg-slate-100 text-slate-600";
  }
};

const AdminSubscriptions = () => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);

  const [activeTab, setActiveTab] = useState<Tab>("subscriptions");
  const [subscriptionFilter, setSubscriptionFilter] = useState("ALL");
  const [deliveryFilter, setDeliveryFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [subscriptionResponse, deliveryResponse] =
        await Promise.all([
          api.get<Subscription[]>("/admin/subscriptions"),
          api.get<Delivery[]>("/admin/subscriptions/deliveries"),
        ]);

      setSubscriptions(subscriptionResponse.data);
      setDeliveries(deliveryResponse.data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to load subscription information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeCount = subscriptions.filter(
    (item) => item.status === "ACTIVE"
  ).length;

  const pausedCount = subscriptions.filter(
    (item) => item.status === "PAUSED"
  ).length;

  const cancelledCount = subscriptions.filter(
    (item) => item.status === "CANCELLED"
  ).length;

  const today = new Date().toLocaleDateString("en-CA");

  const todayDeliveries = deliveries.filter(
    (item) => item.deliveryDate === today
  ).length;

  const failedDeliveries = deliveries.filter(
    (item) => item.status === "FAILED"
  ).length;

  const filteredSubscriptions = useMemo(() => {
    return subscriptions.filter((item) => {
      const matchesStatus =
        subscriptionFilter === "ALL" ||
        item.status === subscriptionFilter;

      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        item.customerName?.toLowerCase().includes(query) ||
        item.customerEmail?.toLowerCase().includes(query) ||
        item.productName?.toLowerCase().includes(query) ||
        item.productSku?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [subscriptions, subscriptionFilter, search]);

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((item) => {
      const matchesStatus =
        deliveryFilter === "ALL" ||
        item.status === deliveryFilter;

      const matchesDate =
        !deliveryDate || item.deliveryDate === deliveryDate;

      const query = search.toLowerCase().trim();

      const matchesSearch =
        !query ||
        item.customerName?.toLowerCase().includes(query) ||
        item.customerEmail?.toLowerCase().includes(query) ||
        item.productName?.toLowerCase().includes(query);

      return matchesStatus && matchesDate && matchesSearch;
    });
  }, [deliveries, deliveryFilter, deliveryDate, search]);

  const performAction = async (
    key: string,
    action: () => Promise<any>
  ) => {
    setActionLoading(key);
    setError("");
    setSuccess("");

    try {
      const response = await action();

      setSuccess(
        response.data?.message || "Operation completed successfully."
      );

      await loadData();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "The operation could not be completed."
      );
    } finally {
      setActionLoading(null);
    }
  };

  const changeSubscriptionStatus = (
    subscription: Subscription,
    action: "pause" | "resume" | "cancel"
  ) => {
    const actionLabels = {
      pause: "pause",
      resume: "resume",
      cancel: "cancel",
    };

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabels[action]} the subscription for ${subscription.customerName}?`
    );

    if (!confirmed) return;

    performAction(
      `${action}-${subscription.id}`,
      () =>
        api.patch(
          `/admin/subscriptions/${subscription.id}/${action}`
        )
    );
  };

  const retryDelivery = (delivery: Delivery) => {
    const confirmed = window.confirm(
      `Retry order generation for ${delivery.customerName}'s ${delivery.productName} delivery?`
    );

    if (!confirmed) return;

    performAction(
      `retry-${delivery.id}`,
      () =>
        api.post(
          `/admin/subscriptions/deliveries/${delivery.id}/retry`
        )
    );
  };

  const StatCard = ({
    title,
    value,
    icon: Icon,
    color,
  }: {
    title: string;
    value: number;
    icon: any;
    color: string;
  }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h2 className="mt-2 text-3xl font-bold text-slate-900">
            {value}
          </h2>
        </div>

        <div className={`rounded-xl p-3 ${color}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium text-emerald-700">
            <CalendarDays size={18} />
            RECURRING DELIVERIES
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Subscription Management
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Manage customer subscriptions and recurring deliveries.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh Data
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Subscriptions"
          value={subscriptions.length}
          icon={Users}
          color="bg-blue-50 text-blue-700"
        />

        <StatCard
          title="Active Subscriptions"
          value={activeCount}
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-700"
        />

        <StatCard
          title="Today's Deliveries"
          value={todayDeliveries}
          icon={Truck}
          color="bg-amber-50 text-amber-700"
        />

        <StatCard
          title="Failed Deliveries"
          value={failedDeliveries}
          icon={AlertCircle}
          color="bg-red-50 text-red-700"
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200">
        <button
          onClick={() => {
            setActiveTab("subscriptions");
            setSearch("");
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === "subscriptions"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users size={18} />
          Subscriptions ({subscriptions.length})
        </button>

        <button
          onClick={() => {
            setActiveTab("deliveries");
            setSearch("");
          }}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${
            activeTab === "deliveries"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Truck size={18} />
          Deliveries ({deliveries.length})
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search customer or product..."
              className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          {activeTab === "subscriptions" ? (
            <select
              value={subscriptionFilter}
              onChange={(event) =>
                setSubscriptionFilter(event.target.value)
              }
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
            >
              <option value="ALL">All Subscriptions</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          ) : (
            <>
              <input
                type="date"
                value={deliveryDate}
                onChange={(event) => setDeliveryDate(event.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              />

              <select
                value={deliveryFilter}
                onChange={(event) =>
                  setDeliveryFilter(event.target.value)
                }
                className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Deliveries</option>
                <option value="SCHEDULED">Scheduled</option>
                <option value="GENERATED">Generated</option>
                <option value="FAILED">Failed</option>
                <option value="SKIPPED">Skipped</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
          <RefreshCw
            size={28}
            className="mx-auto animate-spin text-emerald-600"
          />
          <p className="mt-3 text-sm text-slate-500">
            Loading subscription information...
          </p>
        </div>
      ) : activeTab === "subscriptions" ? (
        /* Subscription Table */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <div>
              <h2 className="font-semibold text-slate-900">
                Customer Subscriptions
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                View and manage recurring customer orders.
              </p>
            </div>

            <span className="text-sm text-slate-500">
              {filteredSubscriptions.length} records
            </span>
          </div>

          {filteredSubscriptions.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarDays
                size={38}
                className="mx-auto text-slate-300"
              />
              <h3 className="mt-3 font-semibold text-slate-800">
                No subscriptions found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing the filters or wait for customers to subscribe.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Quantity</th>
                    <th className="px-5 py-4">Schedule</th>
                    <th className="px-5 py-4">Start Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredSubscriptions.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.customerName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.customerEmail}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {item.customerPhone || "No phone"}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {item.productName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          SKU: {item.productSku}
                        </p>
                      </td>

                      <td className="px-5 py-4 font-medium">
                        {item.quantity}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                          {item.scheduleType}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatDate(item.startDate)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {item.status === "ACTIVE" && (
                            <button
                              title="Pause subscription"
                              disabled={actionLoading !== null}
                              onClick={() =>
                                changeSubscriptionStatus(item, "pause")
                              }
                              className="rounded-lg border border-amber-200 p-2 text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                            >
                              {actionLoading === `pause-${item.id}` ? (
                                <RefreshCw size={16} className="animate-spin" />
                              ) : (
                                <Pause size={16} />
                              )}
                            </button>
                          )}

                          {item.status === "PAUSED" && (
                            <button
                              title="Resume subscription"
                              disabled={actionLoading !== null}
                              onClick={() =>
                                changeSubscriptionStatus(item, "resume")
                              }
                              className="rounded-lg border border-emerald-200 p-2 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                            >
                              {actionLoading === `resume-${item.id}` ? (
                                <RefreshCw size={16} className="animate-spin" />
                              ) : (
                                <Play size={16} />
                              )}
                            </button>
                          )}

                          {item.status !== "CANCELLED" && (
                            <button
                              title="Cancel subscription"
                              disabled={actionLoading !== null}
                              onClick={() =>
                                changeSubscriptionStatus(item, "cancel")
                              }
                              className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              <XCircle size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Delivery Table */
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
            <div>
              <h2 className="font-semibold text-slate-900">
                Subscription Deliveries
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Monitor scheduled orders and delivery generation.
              </p>
            </div>

            <span className="text-sm text-slate-500">
              {filteredDeliveries.length} records
            </span>
          </div>

          {filteredDeliveries.length === 0 ? (
            <div className="p-12 text-center">
              <Truck size={38} className="mx-auto text-slate-300" />
              <h3 className="mt-3 font-semibold text-slate-800">
                No deliveries found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing the date or status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Customer</th>
                    <th className="px-5 py-4">Product</th>
                    <th className="px-5 py-4">Delivery Date</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Order ID</th>
                    <th className="px-5 py-4">Failure Details</th>
                    <th className="px-5 py-4">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredDeliveries.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {item.customerName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {item.customerEmail}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {item.productName}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Quantity: {item.quantity}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatDate(item.deliveryDate)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {item.orderId || "—"}
                      </td>

                      <td className="max-w-[220px] px-5 py-4 text-xs text-red-600">
                        {item.failureReason || "—"}
                      </td>

                      <td className="px-5 py-4">
                        {item.status === "FAILED" && (
                          <button
                            onClick={() => retryDelivery(item)}
                            disabled={actionLoading !== null}
                            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {actionLoading === `retry-${item.id}` ? (
                              <RefreshCw size={14} className="animate-spin" />
                            ) : (
                              <RotateCcw size={14} />
                            )}
                            Retry
                          </button>
                        )}

                        {item.status === "GENERATED" && (
                          <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                            <CheckCircle2 size={15} />
                            Order created
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subscription status summary */}
      {activeTab === "subscriptions" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-sm text-emerald-700">Active</p>
            <p className="mt-1 text-2xl font-bold text-emerald-800">
              {activeCount}
            </p>
          </div>

          <div className="rounded-xl border border-amber-100 bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Paused</p>
            <p className="mt-1 text-2xl font-bold text-amber-800">
              {pausedCount}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-600">Cancelled</p>
            <p className="mt-1 text-2xl font-bold text-slate-800">
              {cancelledCount}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSubscriptions;
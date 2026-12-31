import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Package,
  User,
  MapPin,
  Phone,
  Mail,
  Truck,
  CreditCard,
  CheckCircle2,
  Clock,
  Users,
  ShoppingBag,
} from "lucide-react";

import {
  getAdminOrders,
  getAdminDeliveryPartners,
  getAdminOrderLocation,
  updateAdminOrderStatus,
  assignDeliveryPartner,
  markCodPaymentAsPaid,
  type AdminOrder,
  type AdminDeliveryPartner,
  type AdminOrderLocation,
} from "../../services/adminService";

import DeliveryTrackingMap from "../../components/admin/DeliveryTrackingMap";

const statuses = [
  "PLACED",
  "CONFIRMED",
  "PACKED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

const statusColors: Record<string, string> = {
  PLACED: "bg-blue-100 text-blue-700",
  CONFIRMED: "bg-indigo-100 text-indigo-700",
  PACKED: "bg-purple-100 text-purple-700",
  OUT_FOR_DELIVERY: "bg-orange-100 text-orange-700",
  DELIVERED: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700",
};

const formatDate = (date: string) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return date;

  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount ?? 0);

const formatAccuracy = (value: number | null) =>
  value != null ? `±${Number(value).toFixed(1)} m` : "Not available";

const AdminOrders = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [partners, setPartners] = useState<AdminDeliveryPartner[]>([]);
  const [filter, setFilter] = useState("ALL");

  const [draftStatuses, setDraftStatuses] = useState<
    Record<number, string>
  >({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [updatingOrder, setUpdatingOrder] = useState<number | null>(null);
  const [assigningOrder, setAssigningOrder] = useState<number | null>(null);
  const [payingOrder, setPayingOrder] = useState<number | null>(null);

  // GPS tracking state
  const [trackingOrderId, setTrackingOrderId] = useState<number | null>(
    null
  );

  const [trackingData, setTrackingData] =
    useState<AdminOrderLocation | null>(null);

  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState("");

  // -----------------------------------------------------
  // LOAD ORDERS
  // -----------------------------------------------------

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAdminOrders(filter);

      setOrders(data);

      setDraftStatuses(
        Object.fromEntries(
          data.map((order) => [order.orderId, order.status])
        )
      );
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to load orders. Please check the backend connection."
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  // -----------------------------------------------------
  // LOAD DELIVERY PARTNERS
  // -----------------------------------------------------

  const loadPartners = useCallback(async () => {
    try {
      const data = await getAdminDeliveryPartners();

      setPartners(data.filter((partner) => partner.active));
    } catch {
      setPartners([]);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  // -----------------------------------------------------
  // UPDATE ORDER STATUS
  // -----------------------------------------------------

  const handleStatusUpdate = async (order: AdminOrder) => {
    const newStatus = draftStatuses[order.orderId];

    if (!newStatus || newStatus === order.status) return;

    setUpdatingOrder(order.orderId);
    setMessage("");
    setError("");

    try {
      await updateAdminOrderStatus(order.orderId, newStatus);

      setMessage(
        `Order ${order.orderNumber} status updated successfully.`
      );

      await loadOrders();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to update order status."
      );
    } finally {
      setUpdatingOrder(null);
    }
  };

  // -----------------------------------------------------
  // ASSIGN DELIVERY PARTNER
  // -----------------------------------------------------

  const handleAssignPartner = async (
    orderId: number,
    partnerId: number
  ) => {
    if (!partnerId) return;

    setAssigningOrder(orderId);
    setMessage("");
    setError("");

    try {
      await assignDeliveryPartner(orderId, partnerId);

      setMessage("Delivery partner assigned successfully.");

      await loadOrders();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to assign delivery partner."
      );
    } finally {
      setAssigningOrder(null);
    }
  };

  // -----------------------------------------------------
  // MARK COD PAYMENT AS PAID
  // -----------------------------------------------------

  const handleCodPayment = async (order: AdminOrder) => {
    const confirmed = window.confirm(
      `Confirm that ${formatMoney(order.totalAmount)} has been collected in cash for order ${order.orderNumber}?`
    );

    if (!confirmed) return;

    setPayingOrder(order.orderId);
    setMessage("");
    setError("");

    try {
      await markCodPaymentAsPaid(order.orderId);

      setMessage(
        `COD payment for order ${order.orderNumber} marked as PAID successfully.`
      );

      await loadOrders();
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to update COD payment status."
      );
    } finally {
      setPayingOrder(null);
    }
  };

  // -----------------------------------------------------
  // GET GPS TRACKING DETAILS
  // -----------------------------------------------------

  const handleTrackDelivery = async (orderId: number) => {
    if (trackingOrderId === orderId) {
      setTrackingOrderId(null);
      setTrackingData(null);
      setTrackingError("");
      setTrackingLoading(false);
      return;
    }

    setTrackingOrderId(orderId);
    setTrackingData(null);
    setTrackingError("");
    setTrackingLoading(true);

    try {
      const data = await getAdminOrderLocation(orderId);

      setTrackingData(data);
    } catch (err: any) {
      setTrackingError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to retrieve delivery GPS details."
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  // -----------------------------------------------------
  // SUMMARY CALCULATIONS
  // -----------------------------------------------------

  const activePartnerCount = partners.length;

  const pendingOrders = orders.filter(
    (order) =>
      order.status !== "DELIVERED" &&
      order.status !== "CANCELLED"
  ).length;

  const assignedOrders = orders.filter(
    (order) => order.deliveryPartnerId !== null
  ).length;

  const totalRevenue = orders
    .filter((order) => order.paymentStatus === "PAID")
    .reduce((total, order) => total + order.totalAmount, 0);

  // -----------------------------------------------------
  // RENDER
  // -----------------------------------------------------

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
            Order Management
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Manage Orders
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage customer orders, delivery assignments and payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            loadOrders();
            loadPartners();
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh Orders
        </button>
      </div>

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Orders"
          value={orders.length}
          icon={<ShoppingBag size={21} />}
          color="blue"
        />

        <SummaryCard
          title="Pending Orders"
          value={pendingOrders}
          icon={<Clock size={21} />}
          color="orange"
        />

        <SummaryCard
          title="Assigned Orders"
          value={assignedOrders}
          icon={<Truck size={21} />}
          color="green"
        />

        <SummaryCard
          title="Active Delivery Partners"
          value={activePartnerCount}
          icon={<Users size={21} />}
          color="purple"
        />
      </div>

      {/* ORDER FILTER AND REVENUE */}

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-bold text-slate-900">
                Order Directory
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                View and manage customer orders.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="order-filter"
                className="text-sm font-medium text-slate-600"
              >
                Filter
              </label>

              <select
                id="order-filter"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-600"
              >
                <option value="ALL">All Orders</option>

                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white p-2.5 text-emerald-700">
              <CreditCard size={21} />
            </div>

            <div>
              <p className="text-sm font-medium text-emerald-800">
                Paid Order Revenue
              </p>

              <p className="mt-1 text-xl font-bold text-emerald-900">
                {formatMoney(totalRevenue)}
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs text-emerald-700">
            Total of orders currently marked as paid.
          </p>
        </div>
      </div>

      {/* SUCCESS MESSAGE */}

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {/* ERROR MESSAGE */}

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ORDER LIST */}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-14 text-center">
          <Package size={40} className="mx-auto text-slate-300" />

          <h2 className="mt-4 text-lg font-semibold text-slate-800">
            No orders found
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Customer orders will appear here when they are placed.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const canMarkCodPaid =
              order.paymentMethod === "COD" &&
              order.status === "DELIVERED" &&
              order.paymentStatus === "PENDING";

            const assignedPartner = partners.find(
              (partner) =>
                partner.userid === order.deliveryPartnerId
            );

            const isAssignmentDisabled =
              assigningOrder === order.orderId ||
              order.status === "DELIVERED" ||
              order.status === "CANCELLED";

            const isTrackingOpen =
              trackingOrderId === order.orderId;

            return (
              <article
                key={order.orderId}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                {/* ORDER HEADER */}

                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50 p-5 md:flex-row md:items-center">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      <Package size={14} />
                      Order Number
                    </div>

                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      {order.orderNumber}
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(order.orderedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        statusColors[order.status] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status?.replaceAll("_", " ")}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        order.paymentStatus === "PAID"
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      Payment: {order.paymentStatus}
                    </span>

                    {/* GPS TRACKING BUTTON */}

                    <button
                      type="button"
                      onClick={() =>
                        handleTrackDelivery(order.orderId)
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800"
                    >
                      <MapPin size={14} />

                      {isTrackingOpen
                        ? "Hide Tracking"
                        : "Track Delivery"}
                    </button>
                  </div>
                </div>

                {/* ORDER DETAILS */}

                <div className="grid gap-6 p-5 lg:grid-cols-2">

                  {/* CUSTOMER DETAILS AND ADDRESS */}

                  <div className="space-y-5">
                    <section>
                      <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                        <User
                          size={17}
                          className="text-emerald-700"
                        />
                        Customer Details
                      </h3>

                      <div className="rounded-xl bg-slate-50 p-4">
                        <p className="font-semibold text-slate-900">
                          {order.customerName || "Customer"}
                        </p>

                        <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
                          <Mail size={14} />
                          {order.customerEmail || "Email not available"}
                        </p>

                        <p className="mt-1 flex items-center gap-2 text-sm text-slate-600">
                          <Phone size={14} />
                          {order.customerPhone || "Phone not available"}
                        </p>
                      </div>
                    </section>

                    <section>
                      <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                        <MapPin
                          size={17}
                          className="text-emerald-700"
                        />
                        Delivery Address
                      </h3>

                      <div className="rounded-xl border border-slate-200 p-4 text-sm leading-6 text-slate-600">
                        {order.deliveryAddress ||
                          "Address not available"}
                      </div>
                    </section>

                    {/* GPS TRACKING DETAILS */}

                    {isTrackingOpen && (
                      <section className="space-y-4 rounded-xl border border-emerald-200 bg-white p-4">
                        <div>
                          <h3 className="flex items-center gap-2 font-semibold text-slate-800">
                            <MapPin
                              size={18}
                              className="text-emerald-700"
                            />
                            Delivery GPS Tracking
                          </h3>

                          <p className="mt-1 text-xs text-slate-500">
                            Recorded customer and delivery partner locations.
                          </p>
                        </div>

                        {trackingLoading ? (
                          <div className="rounded-lg bg-slate-50 p-8 text-center text-sm text-slate-500">
                            Loading GPS tracking details...
                          </div>
                        ) : trackingError ? (
                          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {trackingError}
                          </div>
                        ) : trackingData &&
                          trackingData.orderId === order.orderId ? (
                          <>
                            <DeliveryTrackingMap
                              customer={
                                trackingData.customerLatitude != null &&
                                trackingData.customerLongitude != null
                                  ? {
                                      latitude: Number(
                                        trackingData.customerLatitude
                                      ),
                                      longitude: Number(
                                        trackingData.customerLongitude
                                      ),
                                      accuracyMeters:
                                        trackingData.customerAccuracyMeters,
                                    }
                                  : null
                              }
                              pickup={
                                trackingData.pickupLatitude != null &&
                                trackingData.pickupLongitude != null
                                  ? {
                                      latitude: Number(
                                        trackingData.pickupLatitude
                                      ),
                                      longitude: Number(
                                        trackingData.pickupLongitude
                                      ),
                                      accuracyMeters:
                                        trackingData.pickupAccuracyMeters,
                                      recordedAt:
                                        trackingData.pickupRecordedAt,
                                    }
                                  : null
                              }
                              delivery={
                                trackingData.deliveryLatitude != null &&
                                trackingData.deliveryLongitude != null
                                  ? {
                                      latitude: Number(
                                        trackingData.deliveryLatitude
                                      ),
                                      longitude: Number(
                                        trackingData.deliveryLongitude
                                      ),
                                      accuracyMeters:
                                        trackingData.deliveryAccuracyMeters,
                                      recordedAt:
                                        trackingData.deliveryRecordedAt,
                                    }
                                  : null
                              }
                            />

                            {/* GPS INFORMATION CARDS */}

                            <div className="grid gap-3 sm:grid-cols-2">
                              <div className="rounded-lg bg-blue-50 p-3">
                                <p className="text-xs font-semibold text-blue-800">
                                  Customer GPS Accuracy
                                </p>

                                <p className="mt-1 text-sm font-bold text-blue-900">
                                  {formatAccuracy(
                                    trackingData.customerAccuracyMeters
                                  )}
                                </p>
                              </div>

                              <div className="rounded-lg bg-amber-50 p-3">
                                <p className="text-xs font-semibold text-amber-800">
                                  Pickup GPS Accuracy
                                </p>

                                <p className="mt-1 text-sm font-bold text-amber-900">
                                  {formatAccuracy(
                                    trackingData.pickupAccuracyMeters
                                  )}
                                </p>
                              </div>

                              <div className="rounded-lg bg-green-50 p-3">
                                <p className="text-xs font-semibold text-green-800">
                                  Delivery GPS Accuracy
                                </p>

                                <p className="mt-1 text-sm font-bold text-green-900">
                                  {formatAccuracy(
                                    trackingData.deliveryAccuracyMeters
                                  )}
                                </p>
                              </div>

                              <div className="rounded-lg bg-slate-100 p-3">
                                <p className="text-xs font-semibold text-slate-600">
                                  Straight-line Distance
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {trackingData.distanceKm != null
                                    ? `${Number(
                                        trackingData.distanceKm
                                      ).toFixed(2)} km`
                                    : "Not calculated"}
                                </p>
                              </div>
                            </div>

                            {/* GPS TIMESTAMPS */}

                            <div className="space-y-2 text-xs text-slate-600">
                              <p>
                                <strong>Pickup recorded:</strong>{" "}
                                {trackingData.pickupRecordedAt
                                  ? formatDate(
                                      trackingData.pickupRecordedAt
                                    )
                                  : "Not recorded"}
                              </p>

                              <p>
                                <strong>Delivery recorded:</strong>{" "}
                                {trackingData.deliveryRecordedAt
                                  ? formatDate(
                                      trackingData.deliveryRecordedAt
                                    )
                                  : "Not recorded"}
                              </p>
                            </div>
                          </>
                        ) : null}
                      </section>
                    )}
                  </div>

                  {/* ORDERED PRODUCTS */}

                  <section>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold text-slate-800">
                      <ShoppingBag
                        size={17}
                        className="text-emerald-700"
                      />
                      Ordered Products
                    </h3>

                    <div className="space-y-3 rounded-xl bg-slate-50 p-4">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.itemId}
                          className="flex justify-between gap-3 border-b border-slate-200 pb-3 last:border-0 last:pb-0"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {item.productName}
                            </p>

                            <p className="mt-1 text-sm text-slate-500">
                              {item.quantity} ×{" "}
                              {formatMoney(item.unitPrice)}
                              {item.unit
                                ? ` / ${item.unit}`
                                : ""}
                            </p>
                          </div>

                          <p className="font-semibold text-slate-900">
                            {formatMoney(item.subtotal)}
                          </p>
                        </div>
                      ))}

                      <div className="flex justify-between border-t border-slate-200 pt-3">
                        <span className="font-semibold text-slate-700">
                          Order Total
                        </span>

                        <span className="text-lg font-bold text-emerald-700">
                          {formatMoney(order.totalAmount)}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500">
                        Payment Method: {order.paymentMethod}
                      </p>
                    </div>
                  </section>
                </div>

                {/* ORDER ACTIONS */}

                <div className="grid gap-5 border-t border-slate-200 bg-slate-50 p-5 lg:grid-cols-2">

                  {/* UPDATE ORDER STATUS */}

                  <section className="rounded-xl border border-slate-200 bg-white p-4">
                    <label className="mb-3 block text-sm font-semibold text-slate-800">
                      Update Order Status
                    </label>

                    <div className="flex gap-2">
                      <select
                        value={
                          draftStatuses[order.orderId] ||
                          order.status
                        }
                        onChange={(e) =>
                          setDraftStatuses((previous) => ({
                            ...previous,
                            [order.orderId]: e.target.value,
                          }))
                        }
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm"
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          handleStatusUpdate(order)
                        }
                        disabled={
                          updatingOrder === order.orderId ||
                          draftStatuses[order.orderId] ===
                            order.status
                        }
                        className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {updatingOrder === order.orderId
                          ? "Saving..."
                          : "Update"}
                      </button>
                    </div>
                  </section>

                  {/* DELIVERY PARTNER */}

                  <section className="rounded-xl border border-emerald-200 bg-white p-4">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <Truck
                          size={17}
                          className="text-emerald-700"
                        />
                        Delivery Partner
                      </label>

                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                        {partners.length} active
                      </span>
                    </div>

                    {order.deliveryPartnerName ? (
                      <div className="mb-3 rounded-lg bg-emerald-50 p-3">
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            size={17}
                            className="text-emerald-700"
                          />

                          <p className="text-sm font-semibold text-emerald-800">
                            Partner Assigned
                          </p>
                        </div>

                        <p className="mt-2 font-semibold text-slate-900">
                          {order.deliveryPartnerName}
                        </p>

                        {assignedPartner?.email && (
                          <p className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                            <Mail size={13} />
                            {assignedPartner.email}
                          </p>
                        )}

                        {assignedPartner?.phone && (
                          <p className="mt-1 flex items-center gap-2 text-xs text-slate-600">
                            <Phone size={13} />
                            {assignedPartner.phone}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mb-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        No delivery partner assigned yet.
                      </div>
                    )}

                    <label
                      htmlFor={`partner-${order.orderId}`}
                      className="mb-2 block text-xs font-medium text-slate-600"
                    >
                      {order.deliveryPartnerId
                        ? "Change assigned partner"
                        : "Select an active delivery partner"}
                    </label>

                    <select
                      id={`partner-${order.orderId}`}
                      value={order.deliveryPartnerId ?? ""}
                      disabled={isAssignmentDisabled}
                      onChange={(e) =>
                        handleAssignPartner(
                          order.orderId,
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm disabled:cursor-not-allowed disabled:bg-slate-100"
                    >
                      <option value="">
                        Select Delivery Partner
                      </option>

                      {partners.map((partner) => (
                        <option
                          key={partner.userid}
                          value={partner.userid}
                        >
                          {partner.fullname} —{" "}
                          {partner.phone || partner.email}
                        </option>
                      ))}
                    </select>

                    {partners.length === 0 && (
                      <p className="mt-2 text-xs text-amber-700">
                        No active delivery partners available. Add or
                        activate a partner from Delivery Partners
                        management.
                      </p>
                    )}

                    {assigningOrder === order.orderId && (
                      <p className="mt-2 text-xs text-emerald-700">
                        Assigning delivery partner...
                      </p>
                    )}

                    {(order.status === "DELIVERED" ||
                      order.status === "CANCELLED") && (
                      <p className="mt-2 text-xs text-slate-500">
                        Partner assignment is disabled for this order.
                      </p>
                    )}
                  </section>

                  {/* COD PAYMENT */}

                  {canMarkCodPaid && (
                    <div className="lg:col-span-2">
                      <div className="flex flex-col justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="font-semibold text-slate-800">
                            Cash on Delivery Payment
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            Confirm that the customer has paid{" "}
                            {formatMoney(order.totalAmount)} in cash.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            handleCodPayment(order)
                          }
                          disabled={
                            payingOrder === order.orderId
                          }
                          className="rounded-lg bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {payingOrder === order.orderId
                            ? "Confirming..."
                            : "Mark COD as Paid"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =====================================================
// SUMMARY CARD
// =====================================================

interface SummaryCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "orange" | "purple";
}

const SummaryCard = ({
  title,
  value,
  icon,
  color,
}: SummaryCardProps) => {
  const colors = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    orange: "bg-orange-50 text-orange-600",
    purple: "bg-purple-50 text-purple-600",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div className={`rounded-lg p-2.5 ${colors[color]}`}>
          {icon}
        </div>
      </div>

      <p className="mt-4 text-3xl font-bold text-slate-900">
        {value}
      </p>
    </div>
  );
};

export default AdminOrders;
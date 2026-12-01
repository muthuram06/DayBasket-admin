import { useCallback, useEffect, useState } from "react";
import {
  getAdminOrders,
  getAdminDeliveryPartners,
  updateAdminOrderStatus,
  assignDeliveryPartner,
  markCodPaymentAsPaid,
  type AdminOrder,
  type AdminDeliveryPartner,
} from "../../services/adminService";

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

  return new Date(date).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatMoney = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(amount ?? 0);

const AdminOrders = () => {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [partners, setPartners] = useState<AdminDeliveryPartner[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [draftStatuses, setDraftStatuses] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<number | null>(null);
  const [assigningOrder, setAssigningOrder] = useState<number | null>(null);
  const [payingOrder, setPayingOrder] = useState<number | null>(null);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Manage Orders
          </h1>
          <p className="mt-2 text-slate-500">
            View customer orders, update order status and assign delivery
            partners.
          </p>
        </div>

        <button
          onClick={() => {
            loadOrders();
            loadPartners();
          }}
          className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh Orders
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <p className="text-sm text-slate-500">
            Total orders displayed
          </p>
          <p className="text-2xl font-bold text-slate-900">
            {orders.length}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="order-filter"
            className="text-sm font-medium text-slate-600"
          >
            Filter:
          </label>

          <select
            id="order-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-green-600"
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

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading orders...
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <h2 className="text-lg font-semibold text-slate-800">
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

            return (
              <div
                key={order.orderId}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 bg-slate-50 p-5 md:flex-row md:items-center">
                  <div>
                    <p className="text-sm text-slate-500">
                      Order Number
                    </p>
                    <h2 className="mt-1 font-bold text-slate-900">
                      {order.orderNumber}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {formatDate(order.orderedAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusColors[order.status] ||
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {order.status?.replaceAll("_", " ")}
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        order.paymentStatus === "PAID"
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      Payment: {order.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="grid gap-6 p-5 lg:grid-cols-2">
                  <div>
                    <h3 className="mb-3 font-semibold text-slate-800">
                      Customer Details
                    </h3>

                    <p className="font-medium text-slate-900">
                      {order.customerName || "Customer"}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {order.customerEmail}
                    </p>

                    <p className="text-sm text-slate-500">
                      {order.customerPhone || "Phone not available"}
                    </p>

                    <h3 className="mb-2 mt-5 font-semibold text-slate-800">
                      Delivery Address
                    </h3>

                    <p className="text-sm text-slate-600">
                      {order.deliveryAddress}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-3 font-semibold text-slate-800">
                      Ordered Products
                    </h3>

                    <div className="space-y-3">
                      {(order.items || []).map((item) => (
                        <div
                          key={item.itemId}
                          className="flex justify-between gap-3 border-b border-slate-100 pb-3"
                        >
                          <div>
                            <p className="font-medium text-slate-800">
                              {item.productName}
                            </p>

                            <p className="text-sm text-slate-500">
                              {item.quantity} ×{" "}
                              {formatMoney(item.unitPrice)}
                              {item.unit ? ` / ${item.unit}` : ""}
                            </p>
                          </div>

                          <p className="font-semibold text-slate-900">
                            {formatMoney(item.subtotal)}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex justify-between">
                      <span className="font-semibold text-slate-700">
                        Order Total
                      </span>

                      <span className="text-lg font-bold text-green-700">
                        {formatMoney(order.totalAmount)}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      Payment Method: {order.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 border-t border-slate-200 bg-slate-50 p-5 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Update Order Status
                    </label>

                    <div className="flex gap-2">
                      <select
                        value={
                          draftStatuses[order.orderId] || order.status
                        }
                        onChange={(e) =>
                          setDraftStatuses((previous) => ({
                            ...previous,
                            [order.orderId]: e.target.value,
                          }))
                        }
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        {statuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleStatusUpdate(order)}
                        disabled={
                          updatingOrder === order.orderId ||
                          draftStatuses[order.orderId] === order.status
                        }
                        className="rounded-lg bg-green-700 px-4 py-2 text-sm font-semibold text-white hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {updatingOrder === order.orderId
                          ? "Saving..."
                          : "Update"}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Assign Delivery Partner
                    </label>

                    <select
                      value={order.deliveryPartnerId ?? ""}
                      disabled={
                        assigningOrder === order.orderId ||
                        order.status === "DELIVERED" ||
                        order.status === "CANCELLED"
                      }
                      onChange={(e) =>
                        handleAssignPartner(
                          order.orderId,
                          Number(e.target.value)
                        )
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                    >
                      <option value="">
                        Select Delivery Partner
                      </option>

                      {partners.map((partner) => (
                        <option
                          key={partner.userid}
                          value={partner.userid}
                        >
                          {partner.fullname} ({partner.email})
                        </option>
                      ))}
                    </select>

                    {order.deliveryPartnerName && (
                      <p className="mt-2 text-xs text-slate-500">
                        Assigned to: {order.deliveryPartnerName}
                      </p>
                    )}

                    {assigningOrder === order.orderId && (
                      <p className="mt-1 text-xs text-slate-500">
                        Assigning partner...
                      </p>
                    )}
                  </div>

                  {canMarkCodPaid && (
                    <div className="md:col-span-2">
                      <div className="flex flex-col justify-between gap-3 rounded-lg border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center">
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
                          onClick={() => handleCodPayment(order)}
                          disabled={payingOrder === order.orderId}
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
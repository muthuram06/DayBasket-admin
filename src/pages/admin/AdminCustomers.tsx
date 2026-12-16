import { useEffect, useMemo, useState } from "react";

import type {
  AdminCustomer,
  AdminCustomerDetail,
} from "../../services/adminService";

import {
  getAdminCustomers,
  getAdminCustomerDetails,
  updateAdminCustomerStatus,
} from "../../services/adminService";

const Customers = () => {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");

  const [selectedCustomer, setSelectedCustomer] =
    useState<AdminCustomerDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");

  // ==========================================
  // LOAD CUSTOMERS
  // ==========================================

  const loadCustomers = async () => {
    try {
      setLoading(true);
      setError("");

      const active =
        filter === "ALL"
          ? undefined
          : filter === "ACTIVE";

      const data = await getAdminCustomers(search, active);

      setCustomers(data);
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "Unable to load customers. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [filter]);

  // ==========================================
  // SEARCH
  // ==========================================

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    loadCustomers();
  };

  // ==========================================
  // CUSTOMER STATISTICS
  // ==========================================

  const totalCustomers = customers.length;

  const activeCustomers = customers.filter(
    (customer) => customer.isActive
  ).length;

  const inactiveCustomers = customers.filter(
    (customer) => !customer.isActive
  ).length;

  // ==========================================
  // CUSTOMER DETAILS
  // ==========================================

  const openCustomerDetails = async (customerId: number) => {
    try {
      setDetailsLoading(true);
      setDetailsError("");
      setSelectedCustomer(null);

      const details = await getAdminCustomerDetails(customerId);

      setSelectedCustomer(details);
    } catch (err: any) {
      setDetailsError(
        err.response?.data?.message ||
          "Unable to load customer details."
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const closeCustomerDetails = () => {
    setSelectedCustomer(null);
    setDetailsError("");
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE CUSTOMER
  // ==========================================

  const handleStatusChange = async (customer: AdminCustomer) => {
    const newStatus = !customer.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "activate" : "deactivate"
      } ${customer.fullName}'s account?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(customer.customerId);

      await updateAdminCustomerStatus(
        customer.customerId,
        newStatus
      );

      await loadCustomers();

      if (
        selectedCustomer?.customerId === customer.customerId
      ) {
        setSelectedCustomer({
          ...selectedCustomer,
          isActive: newStatus,
        });
      }
    } catch (err: any) {
      alert(
        err.response?.data?.message ||
          "Unable to update customer status."
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ==========================================
  // HELPERS
  // ==========================================

  const formatDate = (date: string) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const filteredCustomers = useMemo(
    () => customers,
    [customers]
  );

  // ==========================================
  // PAGE UI
  // ==========================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Manage Customers
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View customer accounts, contact information and delivery
          addresses.
        </p>
      </div>

      {/* STATISTICS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Customers
          </p>

          <p className="mt-2 text-3xl font-bold text-slate-900">
            {totalCustomers}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Customers in current filter
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Active Customers
          </p>

          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {activeCustomers}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Active accounts in current filter
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Inactive Customers
          </p>

          <p className="mt-2 text-3xl font-bold text-rose-600">
            {inactiveCustomers}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Inactive accounts in current filter
          </p>
        </div>

      </div>

      {/* CUSTOMER TABLE */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

        {/* SEARCH AND FILTERS */}

        <div className="flex flex-col gap-4 border-b border-slate-200 p-5 lg:flex-row lg:items-center lg:justify-between">

          <form
            onSubmit={handleSearch}
            className="flex w-full gap-2 lg:max-w-md"
          >
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email or phone..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap gap-2">

            {(["ALL", "ACTIVE", "INACTIVE"] as const).map(
              (item) => (
                <button
                  key={item}
                  onClick={() => setFilter(item)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                    filter === item
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {item === "ALL"
                    ? "All"
                    : item === "ACTIVE"
                    ? "Active"
                    : "Inactive"}
                </button>
              )
            )}

          </div>
        </div>

        {/* ERROR */}

        {error && (
          <div className="m-5 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* TABLE */}

        <div className="overflow-x-auto">

          <table className="w-full min-w-[850px] text-left">

            <thead className="bg-slate-50">
              <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500">

                <th className="px-6 py-4">Customer</th>

                <th className="px-6 py-4">Email</th>

                <th className="px-6 py-4">Phone</th>

                <th className="px-6 py-4">Registered</th>

                <th className="px-6 py-4">Status</th>

                <th className="px-6 py-4 text-right">Actions</th>

              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">

              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    Loading customers...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No customers found.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((customer) => (

                  <tr
                    key={customer.customerId}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="px-6 py-4">

                      <div className="flex items-center gap-3">

                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700">
                          {customer.fullName
                            ?.charAt(0)
                            .toUpperCase() || "C"}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-900">
                            {customer.fullName}
                          </p>

                          <p className="text-xs text-slate-400">
                            Customer #{customer.customerId}
                          </p>
                        </div>

                      </div>

                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {customer.email}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {customer.phone || "Not provided"}
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600">
                      {formatDate(customer.registeredAt)}
                    </td>

                    <td className="px-6 py-4">

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          customer.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {customer.isActive ? "Active" : "Inactive"}
                      </span>

                    </td>

                    <td className="px-6 py-4">

                      <div className="flex justify-end gap-2">

                        <button
                          onClick={() =>
                            openCustomerDetails(customer.customerId)
                          }
                          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </button>

                        <button
                          onClick={() => handleStatusChange(customer)}
                          disabled={
                            updatingId === customer.customerId
                          }
                          className={`rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                            customer.isActive
                              ? "bg-rose-50 text-rose-700 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {updatingId === customer.customerId
                            ? "Updating..."
                            : customer.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>

                      </div>

                    </td>

                  </tr>

                ))
              )}

            </tbody>

          </table>

        </div>

        {/* TABLE FOOTER */}

        <div className="border-t border-slate-200 px-6 py-4 text-sm text-slate-500">
          Showing {filteredCustomers.length} customer
          {filteredCustomers.length === 1 ? "" : "s"}
        </div>

      </div>

      {/* CUSTOMER DETAILS MODAL */}

      {(detailsLoading || selectedCustomer || detailsError) && (

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onClick={closeCustomerDetails}
        >

          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="flex items-center justify-between border-b border-slate-200 p-6">

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Customer Details
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Customer profile and saved addresses
                </p>
              </div>

              <button
                onClick={closeCustomerDetails}
                className="rounded-lg px-3 py-2 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>

            </div>

            {detailsLoading ? (

              <div className="p-12 text-center text-sm text-slate-500">
                Loading customer details...
              </div>

            ) : detailsError ? (

              <div className="m-6 rounded-lg bg-rose-50 p-4 text-sm text-rose-700">
                {detailsError}
              </div>

            ) : selectedCustomer && (

              <div className="space-y-6 p-6">

                {/* PROFILE */}

                <div className="rounded-xl bg-slate-50 p-5">

                  <div className="flex items-center gap-4">

                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-xl font-bold text-indigo-700">
                      {selectedCustomer.fullName
                        ?.charAt(0)
                        .toUpperCase() || "C"}
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-slate-900">
                        {selectedCustomer.fullName}
                      </h3>

                      <p className="text-sm text-slate-500">
                        Customer #{selectedCustomer.customerId}
                      </p>
                    </div>

                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">

                    <div>
                      <p className="text-xs text-slate-400">Email</p>
                      <p className="mt-1 break-all text-sm font-medium text-slate-800">
                        {selectedCustomer.email}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Phone</p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {selectedCustomer.phone || "Not provided"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Registration date</p>
                      <p className="mt-1 text-sm font-medium text-slate-800">
                        {formatDate(selectedCustomer.registeredAt)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-400">Account status</p>

                      <span
                        className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${
                          selectedCustomer.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {selectedCustomer.isActive
                          ? "Active"
                          : "Inactive"}
                      </span>
                    </div>

                  </div>

                </div>

                {/* ADDRESSES */}

                <div>

                  <div className="mb-4 flex items-center justify-between">

                    <h3 className="font-bold text-slate-900">
                      Delivery Addresses
                    </h3>

                    <span className="text-xs text-slate-500">
                      {selectedCustomer.addresses.length} saved
                    </span>

                  </div>

                  {selectedCustomer.addresses.length === 0 ? (

                    <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                      No delivery addresses saved.
                    </div>

                  ) : (

                    <div className="space-y-3">

                      {selectedCustomer.addresses.map((address) => (

                        <div
                          key={address.addressId}
                          className="rounded-xl border border-slate-200 p-4"
                        >

                          <div className="flex items-start justify-between gap-3">

                            <p className="text-sm font-semibold text-slate-900">
                              {address.addressLine}
                            </p>

                            {address.isDefault && (
                              <span className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-700">
                                Default
                              </span>
                            )}

                          </div>

                          <p className="mt-2 text-sm text-slate-600">
                            {address.city}, {address.state}
                          </p>

                          <p className="mt-1 text-sm text-slate-600">
                            PIN: {address.pincode}
                          </p>

                          {address.landmark && (
                            <p className="mt-1 text-sm text-slate-500">
                              Landmark: {address.landmark}
                            </p>
                          )}

                        </div>

                      ))}

                    </div>

                  )}

                </div>

                {/* STATUS ACTION */}

                <div className="flex justify-end border-t border-slate-200 pt-5">

                  <button
                    onClick={() => handleStatusChange(selectedCustomer)}
                    disabled={
                      updatingId === selectedCustomer.customerId
                    }
                    className={`rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-50 ${
                      selectedCustomer.isActive
                        ? "bg-rose-600 text-white hover:bg-rose-700"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {updatingId === selectedCustomer.customerId
                      ? "Updating..."
                      : selectedCustomer.isActive
                      ? "Deactivate Account"
                      : "Activate Account"}
                  </button>

                </div>

              </div>

            )}

          </div>

        </div>

      )}

    </div>
  );
};

export default Customers;
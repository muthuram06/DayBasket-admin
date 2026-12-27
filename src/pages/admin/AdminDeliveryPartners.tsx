import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Users,
  UserCheck,
  UserX,
  PackageCheck,
  Pencil,
  Power,
  X,
  Loader2,
  RefreshCw,
  KeyRound,
  Eye,
  EyeOff,
  Wallet,
} from "lucide-react";

import PartnerFinanceModal from "./PartnerFinanceModal";

import {
  getAdminManagedDeliveryPartners,
  createAdminDeliveryPartner,
  updateAdminDeliveryPartner,
  updateAdminDeliveryPartnerStatus,
  resetAdminDeliveryPartnerPassword,
} from "../../services/adminService";

import type {
  AdminManagedDeliveryPartner,
  CreateDeliveryPartnerRequest,
  UpdateDeliveryPartnerRequest,
} from "../../services/adminService";

type PartnerFilter = "ALL" | "ACTIVE" | "INACTIVE";

const emptyForm = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
};

const AdminDeliveryPartners = () => {
  const [partners, setPartners] = useState<AdminManagedDeliveryPartner[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PartnerFilter>("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPartner, setEditingPartner] =
    useState<AdminManagedDeliveryPartner | null>(null);

  const [form, setForm] = useState(emptyForm);

  // Password reset state
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetPartner, setResetPartner] =
    useState<AdminManagedDeliveryPartner | null>(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [resetError, setResetError] = useState("");
  const [resetSaving, setResetSaving] = useState(false);

  // Partner finance modal state
  const [financePartner, setFinancePartner] =
    useState<AdminManagedDeliveryPartner | null>(null);

  // ==========================================
  // LOAD PARTNERS
  // ==========================================

  const loadPartners = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAdminManagedDeliveryPartners();

      setPartners(data);
    } catch (err: any) {
      console.error("Failed to load delivery partners:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to load delivery partners. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartners();
  }, []);

  // ==========================================
  // SUMMARY
  // ==========================================

  const activeCount = partners.filter((p) => p.isActive).length;
  const inactiveCount = partners.length - activeCount;

  const completedCount = partners.reduce(
    (total, partner) => total + (partner.completedDeliveries || 0),
    0
  );

  // ==========================================
  // SEARCH AND FILTER
  // ==========================================

  const filteredPartners = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return partners.filter((partner) => {
      const matchesSearch =
        !normalizedSearch ||
        partner.fullName?.toLowerCase().includes(normalizedSearch) ||
        partner.email?.toLowerCase().includes(normalizedSearch) ||
        partner.phone?.toLowerCase().includes(normalizedSearch);

      const matchesFilter =
        filter === "ALL" ||
        (filter === "ACTIVE" && partner.isActive) ||
        (filter === "INACTIVE" && !partner.isActive);

      return matchesSearch && matchesFilter;
    });
  }, [partners, search, filter]);

  // ==========================================
  // CREATE PARTNER
  // ==========================================

  const openCreateModal = () => {
    setEditingPartner(null);
    setForm(emptyForm);
    setError("");
    setModalOpen(true);
  };

  // ==========================================
  // EDIT PARTNER
  // ==========================================

  const openEditModal = (partner: AdminManagedDeliveryPartner) => {
    setEditingPartner(partner);

    setForm({
      fullName: partner.fullName || "",
      email: partner.email || "",
      phone: partner.phone || "",
      password: "",
    });

    setError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingPartner(null);
    setForm(emptyForm);
  };

  // ==========================================
  // CREATE / UPDATE PARTNER
  // ==========================================

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const fullName = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const password = form.password;

    if (!fullName || !email || !phone) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!/^\+?[0-9]{10,15}$/.test(phone.replace(/[\s-]/g, ""))) {
      setError("Enter a valid phone number (10–15 digits).");
      return;
    }

    if (!editingPartner && password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      setSaving(true);

      if (editingPartner) {
        const payload: UpdateDeliveryPartnerRequest = {
          fullName,
          email,
          phone,
        };

        await updateAdminDeliveryPartner(
          editingPartner.userId,
          payload
        );

        setSuccess("Delivery partner details updated successfully.");
      } else {
        const payload: CreateDeliveryPartnerRequest = {
          fullName,
          email,
          phone,
          password,
        };

        await createAdminDeliveryPartner(payload);

        setSuccess("Delivery partner created successfully.");
      }

      setModalOpen(false);
      setEditingPartner(null);
      setForm(emptyForm);

      await loadPartners();
    } catch (err: any) {
      console.error("Failed to save delivery partner:", err);

      setError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Unable to save delivery partner. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE PARTNER
  // ==========================================

  const handleStatusChange = async (
    partner: AdminManagedDeliveryPartner
  ) => {
    const action = partner.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${partner.fullName}?`
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await updateAdminDeliveryPartnerStatus(
        partner.userId,
        !partner.isActive
      );

      setSuccess(
        `${partner.fullName} has been ${action}d successfully.`
      );

      await loadPartners();
    } catch (err: any) {
      console.error("Failed to update partner status:", err);

      setError(
        err?.response?.data?.message ||
          "Unable to update delivery partner status."
      );
    }
  };

  // ==========================================
  // OPEN PASSWORD RESET MODAL
  // ==========================================

  const openResetModal = (
    partner: AdminManagedDeliveryPartner
  ) => {
    setResetPartner(partner);

    setNewPassword("");
    setConfirmPassword("");

    setResetError("");
    setShowPassword(false);
    setShowConfirmPassword(false);

    setResetModalOpen(true);
  };

  const closeResetModal = () => {
    if (resetSaving) return;

    setResetModalOpen(false);
    setResetPartner(null);

    setNewPassword("");
    setConfirmPassword("");
    setResetError("");
  };

  // ==========================================
  // RESET PASSWORD
  // ==========================================

  const handlePasswordReset = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setResetError("");
    setSuccess("");

    if (!resetPartner) {
      setResetError("Delivery partner information is missing.");
      return;
    }

    if (!newPassword || !confirmPassword) {
      setResetError("Please fill in both password fields.");
      return;
    }

    if (newPassword.length < 8) {
      setResetError("Password must contain at least 8 characters.");
      return;
    }

    if (newPassword.length > 72) {
      setResetError("Password must not exceed 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setResetError("Passwords do not match.");
      return;
    }

    try {
      setResetSaving(true);

      await resetAdminDeliveryPartnerPassword(
        resetPartner.userId,
        newPassword
      );

      setResetModalOpen(false);
      setResetPartner(null);

      setNewPassword("");
      setConfirmPassword("");

      setSuccess(
        `Password reset successfully for ${resetPartner.fullName}.`
      );
    } catch (err: any) {
      console.error("Failed to reset partner password:", err);

      setResetError(
        err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Unable to reset password. Please try again."
      );
    } finally {
      setResetSaving(false);
    }
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (value: string) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // ==========================================
  // OPEN FINANCIAL WORKSPACE
  // ==========================================

  const openFinanceModal = (
    partner: AdminManagedDeliveryPartner
  ) => {
    setSuccess("");
    setFinancePartner(partner);
  };

  const closeFinanceModal = () => {
    setFinancePartner(null);
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="space-y-7">

      {/* HEADER */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Delivery Partners
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Register, manage and monitor your delivery team.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadPartners}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus size={18} />
            Add Partner
          </button>
        </div>
      </div>

      {/* NOTIFICATIONS */}

      {error && !modalOpen && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Partners"
          value={partners.length}
          icon={<Users size={21} />}
          color="blue"
        />

        <SummaryCard
          title="Active Partners"
          value={activeCount}
          icon={<UserCheck size={21} />}
          color="green"
        />

        <SummaryCard
          title="Inactive Partners"
          value={inactiveCount}
          icon={<UserX size={21} />}
          color="orange"
        />

        <SummaryCard
          title="Completed Deliveries"
          value={completedCount}
          icon={<PackageCheck size={21} />}
          color="purple"
        />
      </div>

      {/* SEARCH AND FILTERS */}

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or phone..."
            className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "ACTIVE", "INACTIVE"] as PartnerFilter[]).map(
            (item) => (
              <button
                key={item}
                onClick={() => setFilter(item)}
                className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                  filter === item
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item === "ALL"
                  ? "All Partners"
                  : item === "ACTIVE"
                    ? "Active"
                    : "Inactive"}
              </button>
            )
          )}
        </div>
      </div>

      {/* PARTNER DIRECTORY */}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Partner Directory
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Showing {filteredPartners.length} of {partners.length} partners
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-500">
            <Loader2 className="animate-spin" size={20} />
            Loading delivery partners...
          </div>
        ) : error && partners.length === 0 ? (
          <div className="px-5 py-14 text-center text-sm text-slate-500">
            Delivery partners could not be loaded.
          </div>
        ) : filteredPartners.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <Users className="mx-auto mb-3 text-slate-300" size={34} />

            <p className="font-medium text-slate-700">
              No delivery partners found
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or add a new partner.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Partner</th>
                  <th className="px-5 py-4">Phone</th>
                  <th className="px-5 py-4">Assigned Orders</th>
                  <th className="px-5 py-4">Completed</th>
                  <th className="px-5 py-4">Joined</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredPartners.map((partner) => (
                  <tr
                    key={partner.userId}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-semibold text-emerald-700">
                          {partner.fullName?.charAt(0)?.toUpperCase() || "D"}
                        </div>

                        <div>
                          <p className="font-semibold text-slate-800">
                            {partner.fullName}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {partner.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {partner.phone || "—"}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {partner.assignedOrders ?? 0}
                    </td>

                    <td className="px-5 py-4 font-medium text-slate-700">
                      {partner.completedDeliveries ?? 0}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(partner.registeredAt)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                          partner.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {partner.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">

                        {/* FINANCIAL WORKSPACE */}

                        <button
                          type="button"
                          title="View earnings and manage payouts"
                          onClick={() => openFinanceModal(partner)}
                          className="rounded-lg border border-emerald-200 bg-emerald-50 p-2 text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <Wallet size={16} />
                        </button>

                        {/* RESET PASSWORD */}

                        <button
                          type="button"
                          title="Reset partner password"
                          onClick={() => openResetModal(partner)}
                          className="rounded-lg border border-blue-200 p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <KeyRound size={16} />
                        </button>

                        {/* EDIT */}

                        <button
                          type="button"
                          title="Edit partner"
                          onClick={() => openEditModal(partner)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 hover:text-emerald-700"
                        >
                          <Pencil size={16} />
                        </button>

                        {/* ACTIVATE / DEACTIVATE */}

                        <button
                          type="button"
                          title={
                            partner.isActive
                              ? "Deactivate partner"
                              : "Activate partner"
                          }
                          onClick={() => handleStatusChange(partner)}
                          className={`rounded-lg border p-2 ${
                            partner.isActive
                              ? "border-red-200 text-red-600 hover:bg-red-50"
                              : "border-emerald-200 text-emerald-600 hover:bg-emerald-50"
                          }`}
                        >
                          <Power size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE / EDIT PARTNER MODAL */}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4">
          <div className="my-8 w-full max-w-lg rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingPartner
                    ? "Edit Delivery Partner"
                    : "Add Delivery Partner"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {editingPartner
                    ? "Update the partner's contact information."
                    : "Create a new delivery partner account."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Full Name *
                </label>

                <input
                  required
                  value={form.fullName}
                  onChange={(event) =>
                    setForm({ ...form, fullName: event.target.value })
                  }
                  placeholder="Enter full name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email Address *
                </label>

                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="partner@example.com"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Phone Number *
                </label>

                <input
                  required
                  value={form.phone}
                  onChange={(event) =>
                    setForm({ ...form, phone: event.target.value })
                  }
                  placeholder="Enter phone number"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>

              {!editingPartner && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Temporary Password *
                  </label>

                  <input
                    required
                    type="password"
                    minLength={8}
                    maxLength={72}
                    value={form.password}
                    onChange={(event) =>
                      setForm({ ...form, password: event.target.value })
                    }
                    placeholder="Minimum 8 characters"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />

                  <p className="mt-1 text-xs text-slate-500">
                    The password will be securely hashed by the backend.
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {saving
                    ? "Saving..."
                    : editingPartner
                      ? "Save Changes"
                      : "Create Partner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}

      {resetModalOpen && resetPartner && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
          <div className="my-8 w-full max-w-md rounded-2xl bg-white shadow-2xl">

            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <KeyRound size={22} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Reset Password
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Set a new partner login password.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeResetModal}
                disabled={resetSaving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handlePasswordReset}
              className="space-y-5 p-6"
            >
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-3">
                <p className="text-sm font-semibold text-slate-800">
                  {resetPartner.fullName}
                </p>

                <p className="mt-1 text-xs text-slate-600">
                  {resetPartner.email}
                </p>
              </div>

              {resetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {resetError}
                </div>
              )}

              {/* NEW PASSWORD */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  New Password *
                </label>

                <div className="relative">
                  <input
                    required
                    type={showPassword ? "text" : "password"}
                    minLength={8}
                    maxLength={72}
                    value={newPassword}
                    onChange={(event) =>
                      setNewPassword(event.target.value)
                    }
                    placeholder="Enter new password"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Password must contain 8–72 characters.
                </p>
              </div>

              {/* CONFIRM PASSWORD */}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Confirm New Password *
                </label>

                <div className="relative">
                  <input
                    required
                    type={showConfirmPassword ? "text" : "password"}
                    minLength={8}
                    maxLength={72}
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Re-enter new password"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 pr-11 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    aria-label={
                      showConfirmPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
              </div>

              {/* SECURITY NOTE */}

              <div className="rounded-lg border border-amber-100 bg-amber-50 p-3">
                <p className="text-xs leading-5 text-amber-800">
                  The new password will replace the existing password.
                  The partner must use the new password for future logins.
                  The password is securely hashed by the backend.
                </p>
              </div>

              {/* ACTION BUTTONS */}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeResetModal}
                  disabled={resetSaving}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={resetSaving}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {resetSaving && (
                    <Loader2 size={16} className="animate-spin" />
                  )}

                  {resetSaving ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PARTNER FINANCIAL WORKSPACE */}

      {financePartner && (
        <PartnerFinanceModal
          partner={financePartner}
          onClose={closeFinanceModal}
          onSuccess={(message) => {
            setSuccess(message);
          }}
        />
      )}
    </div>
  );
};

// ==========================================
// SUMMARY CARD
// ==========================================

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

export default AdminDeliveryPartners;
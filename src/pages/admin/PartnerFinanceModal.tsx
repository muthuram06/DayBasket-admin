import { useEffect, useState } from "react";
import {
  X,
  Wallet,
  TrendingUp,
  CreditCard,
  IndianRupee,
  History,
  Loader2,
  RefreshCw,
  Save,
  ArrowDownToLine,
  ReceiptText,
  CircleAlert,
} from "lucide-react";

import {
  getAdminPartnerEarnings,
  updateAdminPartnerEarningRate,
  recordAdminPartnerPayment,
} from "../../services/adminService";

import type {
  AdminManagedDeliveryPartner,
  AdminPartnerEarnings,
  RecordPartnerPaymentRequest,
} from "../../services/adminService";

interface PartnerFinanceModalProps {
  partner: AdminManagedDeliveryPartner;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

type FinanceTab = "OVERVIEW" | "EARNINGS" | "PAYMENTS";

const emptyFinance: AdminPartnerEarnings = {
  summary: {
    currentRate: 40,
    totalEarned: 0,
    totalPaid: 0,
    pendingBalance: 0,
  },
  earningsHistory: [],
  paymentHistory: [],
};

const currency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const formatDateTime = (value?: string | null) => {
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

const getErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  fallback;

const PartnerFinanceModal = ({
  partner,
  onClose,
  onSuccess,
}: PartnerFinanceModalProps) => {
  const [finance, setFinance] =
    useState<AdminPartnerEarnings>(emptyFinance);

  const [activeTab, setActiveTab] =
    useState<FinanceTab>("OVERVIEW");

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingRate, setSavingRate] = useState(false);
  const [recordingPayment, setRecordingPayment] = useState(false);

  const [pageError, setPageError] = useState("");
  const [rateError, setRateError] = useState("");
  const [paymentError, setPaymentError] = useState("");

  const [earningRate, setEarningRate] = useState("40");

  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    paymentMethod: "UPI" as RecordPartnerPaymentRequest["paymentMethod"],
    referenceNumber: "",
    notes: "",
  });

  const loadFinance = async (showRefresh = false) => {
    try {
      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setPageError("");

      const response = await getAdminPartnerEarnings(partner.userId);

      setFinance({
        summary: {
          currentRate: Number(response.summary?.currentRate ?? 40),
          totalEarned: Number(response.summary?.totalEarned ?? 0),
          totalPaid: Number(response.summary?.totalPaid ?? 0),
          pendingBalance: Number(response.summary?.pendingBalance ?? 0),
        },
        earningsHistory: Array.isArray(response.earningsHistory)
          ? response.earningsHistory
          : [],
        paymentHistory: Array.isArray(response.paymentHistory)
          ? response.paymentHistory
          : [],
      });

      setEarningRate(
        String(Number(response.summary?.currentRate ?? 40))
      );
    } catch (error: any) {
      console.error("Unable to load partner financial details:", error);

      setPageError(
        getErrorMessage(
          error,
          "Unable to load financial information. Please try again."
        )
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, [partner.userId]);

  const handleRateUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setRateError("");

    const rate = Number(earningRate);

    if (!earningRate.trim() || !Number.isFinite(rate) || rate < 0) {
      setRateError("Enter a valid earning rate of ₹0 or more.");
      return;
    }

    if (!/^\d{1,10}(\.\d{1,2})?$/.test(earningRate.trim())) {
      setRateError("Use a maximum of two decimal places.");
      return;
    }

    try {
      setSavingRate(true);

      await updateAdminPartnerEarningRate(partner.userId, rate);

      await loadFinance(true);

      onSuccess(
        `Earning rate updated for ${partner.fullName}.`
      );
    } catch (error: any) {
      console.error("Unable to update earning rate:", error);

      setRateError(
        getErrorMessage(
          error,
          "Unable to update the earning rate."
        )
      );
    } finally {
      setSavingRate(false);
    }
  };

  const handlePaymentSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setPaymentError("");

    const amount = Number(paymentForm.amount);

    if (
      !paymentForm.amount.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setPaymentError("Enter a payment amount greater than ₹0.");
      return;
    }

    if (!/^\d{1,10}(\.\d{1,2})?$/.test(paymentForm.amount.trim())) {
      setPaymentError("Enter an amount with a maximum of two decimal places.");
      return;
    }

    if (amount > finance.summary.pendingBalance) {
      setPaymentError(
        `Payment cannot exceed the pending balance of ${currency(
          finance.summary.pendingBalance
        )}.`
      );
      return;
    }

    try {
      setRecordingPayment(true);

      await recordAdminPartnerPayment(partner.userId, {
        amount,
        paymentMethod: paymentForm.paymentMethod,
        referenceNumber: paymentForm.referenceNumber.trim() || undefined,
        notes: paymentForm.notes.trim() || undefined,
      });

      setPaymentForm({
        amount: "",
        paymentMethod: "UPI",
        referenceNumber: "",
        notes: "",
      });

      await loadFinance(true);
      setActiveTab("PAYMENTS");

      onSuccess(
        `Payment of ${currency(amount)} recorded for ${partner.fullName}.`
      );
    } catch (error: any) {
      console.error("Unable to record partner payment:", error);

      setPaymentError(
        getErrorMessage(
          error,
          "Unable to record the payment. Please try again."
        )
      );
    } finally {
      setRecordingPayment(false);
    }
  };

  const summaryCards = [
    {
      title: "Total earned",
      value: finance.summary.totalEarned,
      description: "Generated from completed deliveries",
      icon: TrendingUp,
      iconStyle: "bg-emerald-50 text-emerald-700",
    },
    {
      title: "Total paid",
      value: finance.summary.totalPaid,
      description: "Payments recorded by admin",
      icon: CreditCard,
      iconStyle: "bg-blue-50 text-blue-700",
    },
    {
      title: "Pending payout",
      value: finance.summary.pendingBalance,
      description: "Balance awaiting payment",
      icon: Wallet,
      iconStyle: "bg-amber-50 text-amber-700",
    },
  ];

  const tabs: { id: FinanceTab; label: string; count?: number }[] = [
    { id: "OVERVIEW", label: "Overview" },
    {
      id: "EARNINGS",
      label: "Delivery earnings",
      count: finance.earningsHistory.length,
    },
    {
      id: "PAYMENTS",
      label: "Payment records",
      count: finance.paymentHistory.length,
    },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
      <div className="my-auto flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-[#f7faf7] shadow-2xl">

        {/* HEADER */}

        <div className="relative overflow-hidden bg-[#123d2b] px-5 py-6 text-white sm:px-7">
          <div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-12 h-40 w-40 rounded-full border border-white/10" />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-emerald-200/20 bg-white/10 px-3 py-1 text-[10px] font-bold tracking-[0.2em] text-emerald-100">
                <Wallet size={13} />
                DAYBASKET · PARTNER LEDGER
              </div>

              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Financial workspace
              </h2>

              <p className="mt-1 text-sm text-emerald-100/75">
                Earnings and payout records for {partner.fullName}.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-white/10 px-2.5 py-1">
                  Partner ID: #{partner.userId}
                </span>

                <span className="rounded-md bg-white/10 px-2.5 py-1">
                  {partner.email}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/20 bg-white/10 p-2.5 text-white transition hover:bg-white/20"
              aria-label="Close financial workspace"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* BODY */}

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">

          {pageError && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <CircleAlert size={19} className="mt-0.5 shrink-0" />
              <div className="flex-1">{pageError}</div>
              <button
                type="button"
                onClick={() => loadFinance(true)}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center gap-3 text-slate-500">
              <Loader2 size={30} className="animate-spin text-emerald-700" />
              <p className="text-sm font-medium">
                Preparing partner ledger...
              </p>
            </div>
          ) : (
            <>
              {/* SUMMARY */}

              <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {summaryCards.map((card) => {
                  const Icon = card.icon;

                  return (
                    <div
                      key={card.title}
                      className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                          {card.title}
                        </p>

                        <div className={`rounded-lg p-2 ${card.iconStyle}`}>
                          <Icon size={18} />
                        </div>
                      </div>

                      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                        {currency(card.value)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {card.description}
                      </p>
                    </div>
                  );
                })}

                <div className="rounded-xl border border-emerald-200 bg-[#eaf5ed] p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                      Rate per delivery
                    </p>

                    <div className="rounded-lg bg-white/80 p-2 text-emerald-800">
                      <IndianRupee size={18} />
                    </div>
                  </div>

                  <p className="mt-4 text-2xl font-bold tracking-tight text-[#145b3b]">
                    {currency(finance.summary.currentRate)}
                  </p>

                  <p className="mt-1 text-xs text-emerald-800/75">
                    Current configured rate
                  </p>
                </div>
              </div>

              {/* TABS AND REFRESH */}

              <div className="mb-5 flex flex-col justify-between gap-3 border-b border-slate-200 sm:flex-row sm:items-center">
                <div className="flex gap-1 overflow-x-auto">
                  {tabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`whitespace-nowrap border-b-2 px-3 py-3 text-sm font-semibold transition ${
                        activeTab === tab.id
                          ? "border-emerald-700 text-emerald-800"
                          : "border-transparent text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {tab.label}

                      {tab.count !== undefined && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => loadFinance(true)}
                  disabled={refreshing}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 sm:self-auto"
                >
                  <RefreshCw
                    size={14}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  Refresh ledger
                </button>
              </div>

              {/* OVERVIEW TAB */}

              {activeTab === "OVERVIEW" && (
                <div className="grid gap-5 xl:grid-cols-2">

                  {/* RATE CONFIGURATION */}

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-start gap-3">
                      <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
                        <TrendingUp size={20} />
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          Earning configuration
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Set the amount earned for each future completed delivery.
                        </p>
                      </div>
                    </div>

                    <form onSubmit={handleRateUpdate} className="space-y-3">
                      <label className="block text-xs font-semibold text-slate-600">
                        Earning rate (INR)
                      </label>

                      <div className="relative">
                        <IndianRupee
                          size={17}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          max="9999999999.99"
                          value={earningRate}
                          onChange={(event) =>
                            setEarningRate(event.target.value)
                          }
                          className="w-full rounded-lg border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-lg font-bold text-slate-900 outline-none transition focus:border-emerald-600 focus:bg-white focus:ring-2 focus:ring-emerald-100"
                          required
                        />
                      </div>

                      {rateError && (
                        <p className="text-xs text-red-600">{rateError}</p>
                      )}

                      <div className="rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-900">
                        This rate applies to deliveries completed after the
                        rate change. Previously generated earnings remain unchanged.
                      </div>

                      <button
                        type="submit"
                        disabled={savingRate}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#176b45] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#105437] disabled:opacity-60"
                      >
                        {savingRate ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Save size={16} />
                        )}
                        {savingRate ? "Saving rate..." : "Save earning rate"}
                      </button>
                    </form>
                  </section>

                  {/* PAYMENT FORM */}

                  <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="mb-4 flex items-start gap-3">
                      <div className="rounded-xl bg-blue-50 p-3 text-blue-700">
                        <ArrowDownToLine size={20} />
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          Record a payout
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Record a payment already made to this partner.
                        </p>
                      </div>
                    </div>

                    <div className="mb-4 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-3">
                      <span className="text-xs font-medium text-slate-500">
                        Available pending balance
                      </span>

                      <span className="text-sm font-bold text-emerald-800">
                        {currency(finance.summary.pendingBalance)}
                      </span>
                    </div>

                    <form onSubmit={handlePaymentSubmit} className="space-y-3">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                          Payment amount (INR) *
                        </label>

                        <input
                          type="number"
                          min="0.01"
                          step="0.01"
                          max={finance.summary.pendingBalance}
                          value={paymentForm.amount}
                          onChange={(event) =>
                            setPaymentForm({
                              ...paymentForm,
                              amount: event.target.value,
                            })
                          }
                          placeholder="Enter payout amount"
                          required
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                          Payment method *
                        </label>

                        <select
                          value={paymentForm.paymentMethod}
                          onChange={(event) =>
                            setPaymentForm({
                              ...paymentForm,
                              paymentMethod: event.target.value as RecordPartnerPaymentRequest["paymentMethod"],
                            })
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        >
                          <option value="UPI">UPI</option>
                          <option value="BANK_TRANSFER">Bank transfer</option>
                          <option value="CASH">Cash</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                          Transaction reference
                        </label>

                        <input
                          value={paymentForm.referenceNumber}
                          onChange={(event) =>
                            setPaymentForm({
                              ...paymentForm,
                              referenceNumber: event.target.value,
                            })
                          }
                          maxLength={120}
                          placeholder="UPI reference / transaction ID"
                          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                          Internal notes
                        </label>

                        <textarea
                          rows={2}
                          maxLength={500}
                          value={paymentForm.notes}
                          onChange={(event) =>
                            setPaymentForm({
                              ...paymentForm,
                              notes: event.target.value,
                            })
                          }
                          placeholder="Optional payment notes"
                          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
                        />
                      </div>

                      {paymentError && (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                          {paymentError}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={
                          recordingPayment ||
                          finance.summary.pendingBalance <= 0
                        }
                        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#174c78] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#103b60] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {recordingPayment ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <ReceiptText size={16} />
                        )}
                        {recordingPayment
                          ? "Recording payment..."
                          : "Record payment"}
                      </button>

                      <p className="text-[11px] leading-5 text-slate-500">
                        This records a payment that has already been made.
                        It does not initiate a bank or UPI transfer.
                      </p>
                    </form>
                  </section>
                </div>
              )}

              {/* EARNINGS HISTORY */}

              {activeTab === "EARNINGS" && (
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-emerald-50 p-2 text-emerald-800">
                        <History size={19} />
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          Delivery earning records
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Earnings generated when orders are marked delivered.
                        </p>
                      </div>
                    </div>
                  </div>

                  {finance.earningsHistory.length === 0 ? (
                    <EmptyState
                      icon={<TrendingUp size={25} />}
                      title="No delivery earnings yet"
                      description="New earnings will appear after this partner completes deliveries."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-3">Order</th>
                            <th className="px-5 py-3">Completed on</th>
                            <th className="px-5 py-3 text-right">Rate</th>
                            <th className="px-5 py-3 text-right">Earned</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {finance.earningsHistory.map((item) => (
                            <tr
                              key={item.earningId}
                              className="hover:bg-emerald-50/30"
                            >
                              <td className="px-5 py-4 font-semibold text-slate-800">
                                {item.orderNumber || `Order #${item.orderId}`}
                              </td>

                              <td className="px-5 py-4 text-slate-500">
                                {formatDateTime(item.earnedAt)}
                              </td>

                              <td className="px-5 py-4 text-right text-slate-600">
                                {currency(item.earningRate)}
                              </td>

                              <td className="px-5 py-4 text-right font-bold text-emerald-800">
                                {currency(item.earningAmount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

              {/* PAYMENT HISTORY */}

              {activeTab === "PAYMENTS" && (
                <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-100 px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                        <CreditCard size={19} />
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900">
                          Payout transaction history
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          Payments recorded for this delivery partner.
                        </p>
                      </div>
                    </div>
                  </div>

                  {finance.paymentHistory.length === 0 ? (
                    <EmptyState
                      icon={<CreditCard size={25} />}
                      title="No payout records"
                      description="Payments recorded by the admin will appear here."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-5 py-3">Payment date</th>
                            <th className="px-5 py-3">Method</th>
                            <th className="px-5 py-3">Reference</th>
                            <th className="px-5 py-3">Notes</th>
                            <th className="px-5 py-3 text-right">Amount</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                          {finance.paymentHistory.map((item) => (
                            <tr
                              key={item.paymentId}
                              className="hover:bg-blue-50/30"
                            >
                              <td className="whitespace-nowrap px-5 py-4 text-slate-600">
                                {formatDateTime(item.paidAt)}
                              </td>

                              <td className="px-5 py-4">
                                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                                  {item.paymentMethod.replaceAll("_", " ")}
                                </span>
                              </td>

                              <td className="px-5 py-4 text-slate-600">
                                {item.referenceNumber || "—"}
                              </td>

                              <td className="max-w-48 truncate px-5 py-4 text-slate-500">
                                {item.notes || "—"}
                              </td>

                              <td className="whitespace-nowrap px-5 py-4 text-right font-bold text-slate-900">
                                {currency(item.amount)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>

        {/* FOOTER */}

        <div className="flex flex-col-reverse gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-[11px] text-slate-400">
            DayBasket financial records · All amounts in INR
          </p>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Close workspace
          </button>
        </div>
      </div>
    </div>
  );
};

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
}

const EmptyState = ({
  icon,
  title,
  description,
}: EmptyStateProps) => (
  <div className="flex min-h-56 flex-col items-center justify-center px-5 py-12 text-center">
    <div className="mb-3 rounded-2xl bg-slate-100 p-4 text-slate-400">
      {icon}
    </div>

    <h4 className="font-semibold text-slate-800">{title}</h4>

    <p className="mt-1 max-w-sm text-sm text-slate-500">
      {description}
    </p>
  </div>
);

export default PartnerFinanceModal;
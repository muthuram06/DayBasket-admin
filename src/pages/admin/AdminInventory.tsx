import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  History,
  Package,
  RefreshCw,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";

import {
  adjustInventory,
  getInventory,
  getInventoryAdjustments,
  type InventoryAdjustment,
  type InventoryProduct,
} from "../../services/inventoryService";

type FilterType = "ALL" | "LOW" | "OUT" | "AVAILABLE";

const LOW_STOCK_LIMIT = 5;

const getErrorMessage = (error: unknown) => {
  const err = error as {
    response?: {
      data?: {
        message?: string;
        detail?: string;
      };
    };
    message?: string;
  };

  return (
    err.response?.data?.message ||
    err.response?.data?.detail ||
    err.message ||
    "Something went wrong. Please try again."
  );
};

const AdminInventory = () => {
  const [products, setProducts] = useState<InventoryProduct[]>([]);
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("ALL");

  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] =
    useState<InventoryProduct | null>(null);

  const [adjustmentType, setAdjustmentType] =
    useState<"ADD" | "REMOVE">("ADD");

  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [inventoryData, historyData] = await Promise.all([
        getInventory(),
        getInventoryAdjustments(),
      ]);

      setProducts(inventoryData);
      setAdjustments(historyData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalProducts = products.length;

  const lowStockProducts = products.filter(
    (product) =>
      product.stockQuantity > 0 &&
      product.stockQuantity <= LOW_STOCK_LIMIT
  );

  const outOfStockProducts = products.filter(
    (product) => product.stockQuantity === 0
  );

  const availableProducts = products.filter(
    (product) => product.stockQuantity > LOW_STOCK_LIMIT
  );

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !keyword ||
        product.productName.toLowerCase().includes(keyword) ||
        product.sku.toLowerCase().includes(keyword) ||
        product.categoryName.toLowerCase().includes(keyword);

      const matchesFilter =
        filter === "ALL" ||
        (filter === "LOW" &&
          product.stockQuantity > 0 &&
          product.stockQuantity <= LOW_STOCK_LIMIT) ||
        (filter === "OUT" && product.stockQuantity === 0) ||
        (filter === "AVAILABLE" &&
          product.stockQuantity > LOW_STOCK_LIMIT);

      return matchesSearch && matchesFilter;
    });
  }, [products, search, filter]);

  const openAdjustment = (product: InventoryProduct) => {
    setSelectedProduct(product);
    setAdjustmentType("ADD");
    setQuantity("1");
    setReason("");
    setError("");
    setSuccess("");
    setShowModal(true);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setSelectedProduct(null);
  };

  const handleAdjustment = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedProduct) return;

    const parsedQuantity = Number(quantity);

    if (
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity <= 0
    ) {
      setError("Enter a valid positive whole-number quantity.");
      return;
    }

    if (!reason.trim()) {
      setError("Please enter the adjustment reason.");
      return;
    }

    if (
      adjustmentType === "REMOVE" &&
      parsedQuantity > selectedProduct.stockQuantity
    ) {
      setError(
        `Only ${selectedProduct.stockQuantity} ${selectedProduct.unit} available.`
      );
      return;
    }

    try {
      setSaving(true);
      setError("");

      const result = await adjustInventory({
        productId: selectedProduct.productId,
        adjustmentType,
        quantity: parsedQuantity,
        reason: reason.trim(),
      });

      setSuccess(
        `${selectedProduct.productName}: stock updated from ${result.previousStock} to ${result.newStock}.`
      );

      setShowModal(false);
      setSelectedProduct(null);

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Inventory Management
          </h1>
          <p className="mt-2 text-slate-500">
            Monitor product stock and manage inventory adjustments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={18} />
          Refresh Inventory
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Products"
          value={totalProducts}
          icon={<Package size={22} />}
          color="text-slate-700"
        />

        <SummaryCard
          title="Available Stock"
          value={availableProducts.length}
          icon={<Boxes size={22} />}
          color="text-emerald-600"
        />

        <SummaryCard
          title="Low Stock"
          value={lowStockProducts.length}
          icon={<AlertTriangle size={22} />}
          color="text-amber-600"
        />

        <SummaryCard
          title="Out of Stock"
          value={outOfStockProducts.length}
          icon={<TrendingDown size={22} />}
          color="text-red-600"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Search size={19} className="text-slate-400" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search product, SKU or category..."
            className="w-full outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {([
            ["ALL", "All Products"],
            ["LOW", "Low Stock"],
            ["OUT", "Out of Stock"],
            ["AVAILABLE", "Available"],
          ] as [FilterType, string][]).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filter === value
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Current Stock
          </h2>
          <span className="text-sm text-slate-500">
            {filteredProducts.length} products
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading inventory...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            No products found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Category</th>
                  <th className="px-5 py-4 font-medium">SKU</th>
                  <th className="px-5 py-4 font-medium">Available Stock</th>
                  <th className="px-5 py-4 font-medium">Stock Status</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => {
                  const isOut = product.stockQuantity === 0;
                  const isLow =
                    product.stockQuantity > 0 &&
                    product.stockQuantity <= LOW_STOCK_LIMIT;

                  return (
                    <tr key={product.productId} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {product.productName}
                        </p>
                        {product.brand && (
                          <p className="text-xs text-slate-400">
                            {product.brand}
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.categoryName}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {product.sku}
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {product.stockQuantity} {product.unit}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            isOut
                              ? "bg-red-100 text-red-700"
                              : isLow
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {isOut
                            ? "OUT OF STOCK"
                            : isLow
                              ? "LOW STOCK"
                              : "AVAILABLE"}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openAdjustment(product)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
                        >
                          Adjust Stock
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4">
          <History size={19} className="text-slate-500" />
          <h2 className="font-semibold text-slate-900">
            Recent Stock Adjustments
          </h2>
        </div>

        {adjustments.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No stock adjustments recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="bg-slate-50 text-sm text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Date</th>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Type</th>
                  <th className="px-5 py-4 font-medium">Quantity</th>
                  <th className="px-5 py-4 font-medium">Stock Change</th>
                  <th className="px-5 py-4 font-medium">Reason</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {adjustments.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-4 text-sm text-slate-600">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-slate-800">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {item.productSku || ""}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.adjustmentType === "ADD"
                            ? "bg-emerald-100 text-emerald-700"
                            : item.adjustmentType === "REMOVE"
                              ? "bg-red-100 text-red-700"
                              : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {item.adjustmentType.replace("_", " ")}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-700">
                      {item.quantity}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-700">
                      {item.previousStock} → {item.newStock}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {item.reason}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-lg rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  Adjust Inventory
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {selectedProduct.productName}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAdjustment} className="space-y-5 p-6">
              <div className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm text-slate-500">Current stock</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {selectedProduct.stockQuantity} {selectedProduct.unit}
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Adjustment Type
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setAdjustmentType("ADD")}
                    className={`flex items-center justify-center gap-2 rounded-lg border p-3 font-semibold ${
                      adjustmentType === "ADD"
                        ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                        : "border-slate-300 text-slate-600"
                    }`}
                  >
                    <TrendingUp size={18} />
                    Add Stock
                  </button>

                  <button
                    type="button"
                    onClick={() => setAdjustmentType("REMOVE")}
                    className={`flex items-center justify-center gap-2 rounded-lg border p-3 font-semibold ${
                      adjustmentType === "REMOVE"
                        ? "border-red-500 bg-red-50 text-red-700"
                        : "border-slate-300 text-slate-600"
                    }`}
                  >
                    <TrendingDown size={18} />
                    Remove Stock
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Quantity
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Reason
                </label>
                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder={
                    adjustmentType === "ADD"
                      ? "Example: New stock received from supplier"
                      : "Example: Damaged or expired products"
                  }
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
                />
              </div>

              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Adjustment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface SummaryCardProps {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

const SummaryCard = ({
  title,
  value,
  icon,
  color,
}: SummaryCardProps) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className={`flex items-center justify-between ${color}`}>
      <p className="text-sm font-medium text-slate-500">{title}</p>
      {icon}
    </div>
    <p className={`mt-3 text-3xl font-bold ${color}`}>{value}</p>
  </div>
);

export default AdminInventory;
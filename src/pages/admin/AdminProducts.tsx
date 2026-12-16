import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminCategories,
  getAdminProducts,
  updateAdminProduct,
  type AdminCategory,
  type AdminProduct,
  type AdminProductRequest,
} from "../../services/adminService";

const emptyForm = {
  categoryId: "",
  name: "",
  slug: "",
  sku: "",
  description: "",
  brand: "",
  price: "",
  discountPrice: "",
  stockQuantity: "0",
  unit: "kg",
  isActive: true,
  imageUrls: "",
};

type ProductForm = typeof emptyForm;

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

const AdminProducts = () => {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProduct | null>(null);

  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [productData, categoryData] = await Promise.all([
        getAdminProducts(),
        getAdminCategories(),
      ]);

      setProducts(productData);
      setCategories(categoryData);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        product.name.toLowerCase().includes(searchText) ||
        product.sku.toLowerCase().includes(searchText) ||
        product.brand?.toLowerCase().includes(searchText);

      const matchesCategory =
        categoryFilter === "ALL" ||
        String(product.categoryId) === categoryFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && product.isActive) ||
        (statusFilter === "INACTIVE" && !product.isActive);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);

  const activeCount = products.filter(
    (product) => product.isActive
  ).length;

  const lowStockCount = products.filter(
    (product) => product.stockQuantity <= 5
  ).length;

  const openCreateForm = () => {
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const openEditForm = (product: AdminProduct) => {
    setEditingProduct(product);

    setForm({
      categoryId: String(product.categoryId),
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      description: product.description || "",
      brand: product.brand || "",
      price: String(product.price),
      discountPrice:
        product.discountPrice == null
          ? ""
          : String(product.discountPrice),
      stockQuantity: String(product.stockQuantity),
      unit: product.unit,
      isActive: product.isActive,
      imageUrls: (product.imageUrls || []).join("\n"),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
    setError("");
  };

  const handleInputChange = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    const price = Number(form.price);
    const discountPrice =
      form.discountPrice.trim() === ""
        ? null
        : Number(form.discountPrice);

    const stockQuantity = Number(form.stockQuantity);
    const categoryId = Number(form.categoryId);

    if (!categoryId || !form.name.trim() || !form.sku.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid product price greater than zero.");
      return;
    }

    if (
      discountPrice !== null &&
      (!Number.isFinite(discountPrice) ||
        discountPrice < 0 ||
        discountPrice >= price)
    ) {
      setError("Discount price must be less than the regular price.");
      return;
    }

    if (
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      setError("Stock quantity must be a non-negative whole number.");
      return;
    }

    const imageUrls = form.imageUrls
      .split(/\r?\n|,/)
      .map((url) => url.trim())
      .filter(Boolean);

    const request: AdminProductRequest = {
      categoryId,
      name: form.name.trim(),
      slug: form.slug.trim(),
      sku: form.sku.trim(),
      description: form.description.trim(),
      brand: form.brand.trim(),
      price,
      discountPrice,
      stockQuantity,
      unit: form.unit.trim(),
      isActive: form.isActive,
      imageUrls,
    };

    try {
      setSaving(true);

      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, request);
        setSuccess("Product updated successfully.");
      } else {
        await createAdminProduct(request);
        setSuccess("Product added successfully.");
      }

      setShowForm(false);
      setEditingProduct(null);
      setForm(emptyForm);

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: AdminProduct) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await deleteAdminProduct(product.id);

      setSuccess(`${product.name} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleToggleStatus = async (product: AdminProduct) => {
    const action = product.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await updateAdminProduct(product.id, {
        categoryId: product.categoryId,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        description: product.description || "",
        brand: product.brand || "",
        price: product.price,
        discountPrice: product.discountPrice,
        stockQuantity: product.stockQuantity,
        unit: product.unit,
        isActive: !product.isActive,
        imageUrls: product.imageUrls || [],
      });

      setSuccess(
        `${product.name} ${action}d successfully.`
      );

      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Manage Products
          </h1>
          <p className="mt-2 text-slate-500">
            Add products, update prices and manage inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="rounded-lg bg-emerald-600 px-5 py-3 font-semibold text-white hover:bg-emerald-700"
        >
          + Add Product
        </button>
      </div>

      {/* Notifications */}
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

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Products</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {products.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active Products</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">
            Low Stock (5 or fewer)
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">
            {lowStockCount}
          </p>
        </div>
      </div>

      {/* Search and filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 md:flex-row">
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by product name, SKU or brand..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
        />

        <select
          value={categoryFilter}
          onChange={(event) => setCategoryFilter(event.target.value)}
          className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
        >
          <option value="ALL">All Categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-emerald-500"
        >
          <option value="ALL">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        <button
          type="button"
          onClick={() => void loadData()}
          className="rounded-lg border border-slate-300 px-4 py-3 font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>

      {/* Product table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">
            Product Inventory
          </h2>
          <span className="text-sm text-slate-500">
            {filteredProducts.length} products
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading products...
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
                  <th className="px-5 py-4 font-medium">Price</th>
                  <th className="px-5 py-4 font-medium">Stock</th>
                  <th className="px-5 py-4 font-medium">Status</th>
                  <th className="px-5 py-4 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.imageUrls?.[0] ? (
                          <img
                            src={product.imageUrls[0]}
                            alt={product.name}
                            className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-xl">
                            🛒
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-slate-900">
                            {product.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            SKU: {product.sku}
                          </p>
                          {product.brand && (
                            <p className="text-xs text-slate-400">
                              {product.brand}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {product.categoryName}
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">
                        ₹{product.finalPrice.toFixed(2)}
                      </p>
                      {product.discountPrice != null && (
                        <p className="text-xs text-slate-400 line-through">
                          ₹{product.price.toFixed(2)}
                        </p>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={
                          product.stockQuantity <= 5
                            ? "font-semibold text-red-600"
                            : "text-slate-700"
                        }
                      >
                        {product.stockQuantity} {product.unit}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          product.isActive
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {product.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(product)}
                          className="rounded-lg border border-amber-300 px-3 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50"
                        >
                          {product.isActive ? "Disable" : "Enable"}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(product)}
                          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                        >
                          Delete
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

      {/* Add/Edit product modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the product information below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Product Name *
                  </label>
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleInputChange}
                    required
                    maxLength={200}
                    placeholder="Example: Fresh Milk"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    SKU *
                  </label>
                  <input
                    name="sku"
                    value={form.sku}
                    onChange={handleInputChange}
                    required
                    maxLength={100}
                    placeholder="Example: MILK-001"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Category *
                  </label>
                  <select
                    name="categoryId"
                    value={form.categoryId}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  >
                    <option value="">Select Category</option>
                    {categories
                      .filter((category) => category.isActive !== false)
                      .map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Brand
                  </label>
                  <input
                    name="brand"
                    value={form.brand}
                    onChange={handleInputChange}
                    maxLength={120}
                    placeholder="Brand name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Regular Price (₹) *
                  </label>
                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={handleInputChange}
                    required
                    placeholder="100.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Discount Price (₹)
                  </label>
                  <input
                    name="discountPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.discountPrice}
                    onChange={handleInputChange}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Stock Quantity *
                  </label>
                  <input
                    name="stockQuantity"
                    type="number"
                    min="0"
                    step="1"
                    value={form.stockQuantity}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Unit *
                  </label>
                  <select
                    name="unit"
                    value={form.unit}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  >
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                    <option value="litre">litre</option>
                    <option value="ml">ml</option>
                    <option value="piece">piece</option>
                    <option value="pack">pack</option>
                    <option value="dozen">dozen</option>
                    <option value="box">box</option>
                    <option value="bottle">bottle</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Slug
                  </label>
                  <input
                    name="slug"
                    value={form.slug}
                    onChange={handleInputChange}
                    maxLength={220}
                    placeholder="Leave blank to generate from product name"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Description
                  </label>
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder="Enter product description..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Product Image URLs
                  </label>
                  <textarea
                    name="imageUrls"
                    value={form.imageUrls}
                    onChange={handleInputChange}
                    rows={3}
                    placeholder={"Enter one image URL per line"}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-emerald-500"
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Add direct image URLs. Enter multiple URLs on separate lines.
                  </p>
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-4">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(event) =>
                        setForm((previous) => ({
                          ...previous,
                          isActive: event.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-800">
                        Active Product
                      </span>
                      <span className="block text-xs text-slate-500">
                        Active products are available for customers to browse.
                      </span>
                    </span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-5">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-600 px-6 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProducts;
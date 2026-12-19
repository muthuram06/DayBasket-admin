import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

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

import {
  Plus,
  Search,
  RefreshCw,
  Package,
  PackageCheck,
  AlertTriangle,
  X,
  Pencil,
  Trash2,
  Power,
  Image as ImageIcon,
  ShoppingBag,
  Filter,
  IndianRupee,
  Tag,
  Boxes,
  CheckCircle2,
} from "lucide-react";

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

const getErrorMessage = (error: unknown): string => {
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

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const AdminProducts = () => {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<number | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [stockFilter, setStockFilter] = useState("ALL");

  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProduct | null>(null);

  const [form, setForm] = useState<ProductForm>(emptyForm);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // --------------------------------------------------
  // LOAD PRODUCTS AND CATEGORIES
  // --------------------------------------------------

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

  // --------------------------------------------------
  // FILTER PRODUCTS
  // --------------------------------------------------

  const filteredProducts = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesSearch =
        !searchText ||
        product.name.toLowerCase().includes(searchText) ||
        product.sku.toLowerCase().includes(searchText) ||
        product.brand?.toLowerCase().includes(searchText) ||
        product.categoryName?.toLowerCase().includes(searchText);

      const matchesCategory =
        categoryFilter === "ALL" ||
        String(product.categoryId) === categoryFilter;

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && product.isActive) ||
        (statusFilter === "INACTIVE" && !product.isActive);

      const matchesStock =
        stockFilter === "ALL" ||
        (stockFilter === "LOW" && product.stockQuantity <= 5) ||
        (stockFilter === "AVAILABLE" && product.stockQuantity > 5) ||
        (stockFilter === "OUT" && product.stockQuantity === 0);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus &&
        matchesStock
      );
    });
  }, [
    products,
    search,
    categoryFilter,
    statusFilter,
    stockFilter,
  ]);

  // --------------------------------------------------
  // DASHBOARD COUNTS
  // --------------------------------------------------

  const activeCount = products.filter(
    (product) => product.isActive
  ).length;

  const inactiveCount = products.length - activeCount;

  const lowStockCount = products.filter(
    (product) =>
      product.stockQuantity > 0 && product.stockQuantity <= 5
  ).length;

  const outOfStockCount = products.filter(
    (product) => product.stockQuantity === 0
  ).length;

  // --------------------------------------------------
  // FORM HANDLERS
  // --------------------------------------------------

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
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // --------------------------------------------------
  // IMAGE URL PREVIEW
  // --------------------------------------------------

  const imagePreviewUrls = form.imageUrls
    .split(/\r?\n|,/)
    .map((url) => url.trim())
    .filter((url) => /^https?:\/\/.+/i.test(url))
    .slice(0, 5);

  // --------------------------------------------------
  // SAVE PRODUCT
  // --------------------------------------------------

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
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

    if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
      setError("Stock quantity must be a non-negative whole number.");
      return;
    }

    const imageUrls = form.imageUrls
      .split(/\r?\n|,/)
      .map((url) => url.trim())
      .filter(Boolean);

    const invalidImageUrl = imageUrls.some(
      (url) => !/^https?:\/\/.+/i.test(url)
    );

    if (invalidImageUrl) {
      setError("Please enter valid HTTP or HTTPS image URLs.");
      return;
    }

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

  // --------------------------------------------------
  // DELETE PRODUCT
  // --------------------------------------------------

  const handleDelete = async (product: AdminProduct) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(product.id);
      setError("");
      setSuccess("");

      await deleteAdminProduct(product.id);

      setSuccess(`${product.name} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // --------------------------------------------------
  // ACTIVATE / DEACTIVATE PRODUCT
  // --------------------------------------------------

  const handleToggleStatus = async (product: AdminProduct) => {
    const action = product.isActive ? "deactivate" : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      setActionId(product.id);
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

      setSuccess(`${product.name} ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionId(null);
    }
  };

  // --------------------------------------------------
  // SUMMARY CARD
  // --------------------------------------------------

  const SummaryCard = ({
    title,
    value,
    subtitle,
    icon: Icon,
    iconClass,
  }: {
    title: string;
    value: number;
    subtitle: string;
    icon: typeof Package;
    iconClass: string;
  }) => (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs text-slate-500">{subtitle}</p>
        </div>

        <div className={`rounded-xl p-3 ${iconClass}`}>
          <Icon size={22} />
        </div>
      </div>
    </div>
  );

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="min-h-full space-y-7 pb-10">
      {/* PAGE HEADER */}

      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-700">
            <ShoppingBag size={16} />
            Store Management
          </div>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Product Inventory
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your products, pricing, categories and stock levels.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 hover:shadow-md"
        >
          <Plus size={19} />
          Add New Product
        </button>
      </div>

      {/* NOTIFICATIONS */}

      {error && !showForm && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertTriangle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            className="ml-auto"
            aria-label="Dismiss error"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p>{success}</p>
          <button
            type="button"
            onClick={() => setSuccess("")}
            className="ml-auto"
            aria-label="Dismiss success"
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* SUMMARY CARDS */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Products"
          value={products.length}
          subtitle="Products in your inventory"
          icon={Package}
          iconClass="bg-blue-50 text-blue-600"
        />

        <SummaryCard
          title="Active Products"
          value={activeCount}
          subtitle={`${inactiveCount} inactive products`}
          icon={PackageCheck}
          iconClass="bg-emerald-50 text-emerald-600"
        />

        <SummaryCard
          title="Low Stock"
          value={lowStockCount}
          subtitle="5 or fewer units remaining"
          icon={AlertTriangle}
          iconClass="bg-amber-50 text-amber-600"
        />

        <SummaryCard
          title="Out of Stock"
          value={outOfStockCount}
          subtitle="Products requiring restocking"
          icon={Boxes}
          iconClass="bg-red-50 text-red-600"
        />
      </div>

      {/* INVENTORY SECTION */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* SECTION HEADER */}

        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              All Products
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              View and manage your complete product catalogue.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* SEARCH AND FILTERS */}

        <div className="grid grid-cols-1 gap-3 border-b border-slate-100 bg-slate-50/60 p-5 sm:grid-cols-2 xl:grid-cols-4">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search products, SKU, brand..."
              className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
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
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Status</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <select
            value={stockFilter}
            onChange={(event) => setStockFilter(event.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Stock Levels</option>
            <option value="AVAILABLE">Available</option>
            <option value="LOW">Low Stock</option>
            <option value="OUT">Out of Stock</option>
          </select>
        </div>

        {/* TABLE HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            <span className="text-sm font-semibold text-slate-700">
              Inventory List
            </span>
          </div>

          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            {filteredProducts.length} products
          </span>
        </div>

        {/* PRODUCT TABLE */}

        {loading ? (
          <div className="space-y-4 p-8">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse rounded-xl bg-slate-100"
              />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <PackageSearchIcon />
            </div>

            <h3 className="mt-5 text-lg font-bold text-slate-800">
              No products found
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Try changing your search or filter options.
            </p>

            <button
              type="button"
              onClick={() => {
                setSearch("");
                setCategoryFilter("ALL");
                setStatusFilter("ALL");
                setStockFilter("ALL");
              }}
              className="mt-5 text-sm font-semibold text-emerald-700 hover:underline"
            >
              Clear all filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="border-y border-slate-100 bg-slate-50 text-xs font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Stock</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    {/* PRODUCT */}

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {product.imageUrls?.[0] ? (
                          <img
                            src={product.imageUrls[0]}
                            alt={product.name}
                            className="h-14 w-14 rounded-xl border border-slate-200 bg-white object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                            <ImageIcon size={23} />
                          </div>
                        )}

                        <div className="min-w-0">
                          <p className="max-w-[230px] truncate text-sm font-bold text-slate-900">
                            {product.name}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            SKU: {product.sku}
                          </p>

                          {product.brand && (
                            <p className="mt-1 text-xs text-slate-400">
                              {product.brand}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* CATEGORY */}

                    <td className="px-5 py-4">
                      <span className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700">
                        <Tag size={13} />
                        {product.categoryName}
                      </span>
                    </td>

                    {/* PRICE */}

                    <td className="px-5 py-4">
                      <p className="text-sm font-bold text-slate-900">
                        {formatPrice(product.finalPrice)}
                      </p>

                      {product.discountPrice != null && (
                        <p className="mt-1 text-xs text-slate-400 line-through">
                          {formatPrice(product.price)}
                        </p>
                      )}
                    </td>

                    {/* STOCK */}

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <span
                          className={`text-sm font-bold ${
                            product.stockQuantity === 0
                              ? "text-red-600"
                              : product.stockQuantity <= 5
                                ? "text-amber-600"
                                : "text-emerald-700"
                          }`}
                        >
                          {product.stockQuantity} {product.unit}
                        </span>

                        <span className="text-xs text-slate-400">
                          {product.stockQuantity === 0
                            ? "Out of stock"
                            : product.stockQuantity <= 5
                              ? "Low stock"
                              : "In stock"}
                        </span>
                      </div>
                    </td>

                    {/* STATUS */}

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                          product.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            product.isActive
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {product.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </td>

                    {/* ACTIONS */}

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => openEditForm(product)}
                          disabled={actionId === product.id}
                          title="Edit product"
                          className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleStatus(product)
                          }
                          disabled={actionId === product.id}
                          title={
                            product.isActive
                              ? "Deactivate product"
                              : "Activate product"
                          }
                          className="rounded-lg border border-slate-200 p-2.5 text-amber-600 transition hover:border-amber-200 hover:bg-amber-50 disabled:opacity-50"
                        >
                          <Power size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDelete(product)}
                          disabled={actionId === product.id}
                          title="Delete product"
                          className="rounded-lg border border-slate-200 p-2.5 text-red-600 transition hover:border-red-200 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE FOOTER */}

        {!loading && filteredProducts.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
            Showing {filteredProducts.length} of {products.length} products
          </div>
        )}
      </section>

      {/* ADD / EDIT PRODUCT MODAL */}

      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeForm();
          }}
        >
          <div className="my-4 w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            {/* MODAL HEADER */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-5 sm:px-7">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
                  <Package size={15} />
                  Product Management
                </div>

                <h2 className="mt-2 text-xl font-bold text-slate-900">
                  {editingProduct ? "Edit Product" : "Add New Product"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter product details and manage its inventory.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            {/* FORM */}

            <form onSubmit={handleSubmit} className="space-y-7 p-5 sm:p-7">
              {error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  <AlertTriangle size={18} className="mt-0.5 shrink-0" />
                  {error}
                </div>
              )}

              {/* BASIC INFORMATION */}

              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                    <ShoppingBag size={17} />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    Basic Information
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <FormField label="Product Name *">
                    <input
                      name="name"
                      value={form.name}
                      onChange={handleInputChange}
                      required
                      maxLength={200}
                      placeholder="Example: Fresh Milk"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="SKU *">
                    <input
                      name="sku"
                      value={form.sku}
                      onChange={handleInputChange}
                      required
                      maxLength={100}
                      placeholder="Example: MILK-001"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Category *">
                    <select
                      name="categoryId"
                      value={form.categoryId}
                      onChange={handleInputChange}
                      required
                      className={inputClass}
                    >
                      <option value="">Select Category</option>

                      {categories
                        .filter(
                          (category) => category.isActive !== false
                        )
                        .map((category) => (
                          <option
                            key={category.id}
                            value={category.id}
                          >
                            {category.name}
                          </option>
                        ))}
                    </select>
                  </FormField>

                  <FormField label="Brand">
                    <input
                      name="brand"
                      value={form.brand}
                      onChange={handleInputChange}
                      maxLength={120}
                      placeholder="Brand name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Slug">
                    <input
                      name="slug"
                      value={form.slug}
                      onChange={handleInputChange}
                      maxLength={220}
                      placeholder="Leave blank to generate from product name"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Unit *">
                    <select
                      name="unit"
                      value={form.unit}
                      onChange={handleInputChange}
                      required
                      className={inputClass}
                    >
                      <option value="kg">Kilogram (kg)</option>
                      <option value="g">Gram (g)</option>
                      <option value="litre">Litre</option>
                      <option value="ml">Millilitre (ml)</option>
                      <option value="piece">Piece</option>
                      <option value="pack">Pack</option>
                      <option value="dozen">Dozen</option>
                      <option value="box">Box</option>
                      <option value="bottle">Bottle</option>
                    </select>
                  </FormField>

                  <div className="md:col-span-2">
                    <FormField label="Product Description">
                      <textarea
                        name="description"
                        value={form.description}
                        onChange={handleInputChange}
                        rows={4}
                        placeholder="Describe the product, its quality and key details..."
                        className={inputClass}
                      />
                    </FormField>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* PRICE AND STOCK */}

              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="rounded-lg bg-blue-50 p-2 text-blue-700">
                    <IndianRupee size={17} />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    Pricing and Inventory
                  </h3>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  <FormField label="Regular Price (₹) *">
                    <input
                      name="price"
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.price}
                      onChange={handleInputChange}
                      required
                      placeholder="100.00"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Discount Price (₹)">
                    <input
                      name="discountPrice"
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.discountPrice}
                      onChange={handleInputChange}
                      placeholder="Optional"
                      className={inputClass}
                    />
                  </FormField>

                  <FormField label="Stock Quantity *">
                    <input
                      name="stockQuantity"
                      type="number"
                      min="0"
                      step="1"
                      value={form.stockQuantity}
                      onChange={handleInputChange}
                      required
                      className={inputClass}
                    />
                  </FormField>

                  <div className="flex items-end">
                    <div className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <p className="text-xs font-medium text-slate-500">
                        Customer selling price
                      </p>

                      <p className="mt-1 text-lg font-bold text-emerald-700">
                        {form.price &&
                        Number.isFinite(Number(form.price))
                          ? formatPrice(
                              form.discountPrice.trim() &&
                                Number(form.discountPrice) > 0
                                ? Number(form.discountPrice)
                                : Number(form.price)
                            )
                          : "₹0.00"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100" />

              {/* PRODUCT IMAGES */}

              <div>
                <div className="mb-4 flex items-center gap-2">
                  <div className="rounded-lg bg-purple-50 p-2 text-purple-700">
                    <ImageIcon size={17} />
                  </div>

                  <h3 className="font-bold text-slate-900">
                    Product Images
                  </h3>
                </div>

                <FormField label="Product Image URLs">
                  <textarea
                    name="imageUrls"
                    value={form.imageUrls}
                    onChange={handleInputChange}
                    rows={4}
                    placeholder={
                      "https://example.com/product-image-1.jpg\nhttps://example.com/product-image-2.jpg"
                    }
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Enter direct image URLs. Add one URL per line. The first
                    image will be used as the main product image.
                  </p>
                </FormField>

                {imagePreviewUrls.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Image Preview
                    </p>

                    <div className="flex flex-wrap gap-3">
                      {imagePreviewUrls.map((url, index) => (
                        <div
                          key={`${url}-${index}`}
                          className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                        >
                          <img
                            src={url}
                            alt={`Product preview ${index + 1}`}
                            className="h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.opacity = "0.2";
                            }}
                          />

                          {index === 0 && (
                            <span className="absolute bottom-0 left-0 right-0 bg-emerald-600 py-1 text-center text-[9px] font-bold text-white">
                              MAIN IMAGE
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-100" />

              {/* PRODUCT STATUS */}

              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-emerald-300">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      isActive: event.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-emerald-600"
                />

                <div>
                  <p className="text-sm font-bold text-slate-800">
                    Active Product
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Active products can be displayed to customers.
                  </p>
                </div>
              </label>

              {/* FORM ACTIONS */}

              <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-7 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <RefreshCw size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={17} />
                      {editingProduct
                        ? "Save Changes"
                        : "Create Product"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// --------------------------------------------------
// REUSABLE FORM COMPONENTS
// --------------------------------------------------

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

const FormField = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className="mb-2 block text-sm font-semibold text-slate-700">
      {label}
    </label>
    {children}
  </div>
);

const PackageSearchIcon = () => (
  <Search size={28} />
);

export default AdminProducts;
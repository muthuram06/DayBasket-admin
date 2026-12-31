import api from "./api";

// =====================================================
// ORDER TYPES
// =====================================================

export interface AdminOrderItem {
  itemId: number;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  subtotal: number;
}

export interface AdminOrder {
  orderId: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryPartnerId: number | null;
  deliveryPartnerName: string | null;
  totalAmount: number;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  deliveryAddress: string;
  orderedAt: string;

  // Customer-selected GPS destination
  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  deliveryAccuracyMeters: number | null;

  items: AdminOrderItem[];
}

// GPS details returned by GET /admin/orders/{orderId}/location
export interface AdminOrderLocation {
  orderId: number;
  orderNumber: string;
  partnerId: number | null;

  customerLatitude: number | null;
  customerLongitude: number | null;
  customerAccuracyMeters: number | null;

  pickupLatitude: number | null;
  pickupLongitude: number | null;
  pickupAccuracyMeters: number | null;
  pickupRecordedAt: string | null;

  deliveryLatitude: number | null;
  deliveryLongitude: number | null;
  deliveryAccuracyMeters: number | null;
  deliveryRecordedAt: string | null;

  distanceKm: number | null;
}

// Legacy format used by the existing Orders page.
// Keep these lowercase property names for compatibility.
export interface AdminDeliveryPartner {
  userid: number;
  fullname: string;
  email: string;
  phone: string;
  active: boolean;
  registeredat: string;
  assignedcustomers?: number;
}

// New backend response format used by the management page.
export interface AdminManagedDeliveryPartner {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  isActive: boolean;
  registeredAt: string;
  assignedOrders: number;
  completedDeliveries: number;
}

export interface CreateDeliveryPartnerRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface UpdateDeliveryPartnerRequest {
  fullName: string;
  email: string;
  phone: string;
}

// =====================================================
// PRODUCT TYPES
// =====================================================

export interface AdminProduct {
  id: number;
  categoryId: number;
  categoryName: string;
  name: string;
  slug: string;
  sku: string;
  description: string | null;
  brand: string | null;
  price: number;
  discountPrice: number | null;
  finalPrice: number;
  stockQuantity: number;
  unit: string;
  isActive: boolean;
  imageUrls: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategory {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  isActive?: boolean;
}

export interface AdminCategoryRequest {
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
}

export const createAdminCategory = async (
  request: AdminCategoryRequest
): Promise<AdminCategory> => {
  const response = await api.post<AdminCategory>(
    "/admin/categories",
    request
  );
  return response.data;
};

export const updateAdminCategory = async (
  categoryId: number,
  request: AdminCategoryRequest
): Promise<AdminCategory> => {
  const response = await api.put<AdminCategory>(
    `/admin/categories/${categoryId}`,
    request
  );
  return response.data;
};

export const deleteAdminCategory = async (categoryId: number) => {
  const response = await api.delete(
    `/admin/categories/${categoryId}`
  );
  return response.data;
};

export interface AdminProductRequest {
  categoryId: number;
  name: string;
  slug: string;
  sku: string;
  description: string;
  brand: string;
  price: number;
  discountPrice: number | null;
  stockQuantity: number;
  unit: string;
  isActive: boolean;
  imageUrls: string[];
}

// =====================================================
// CUSTOMER TYPES
// =====================================================

export interface AdminCustomer {
  customerId: number;
  userId: number;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  registeredAt: string;
}

export interface AdminCustomerAddress {
  addressId: number;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  landmark: string | null;
  isDefault: boolean;
}

export interface AdminCustomerDetail extends AdminCustomer {
  addresses: AdminCustomerAddress[];
}

// =====================================================
// RESPONSE NORMALIZATION HELPERS
// =====================================================

const getValue = (
  obj: Record<string, any>,
  ...keys: string[]
): any => {
  for (const key of keys) {
    if (obj[key] !== undefined && obj[key] !== null) {
      return obj[key];
    }
  }

  return undefined;
};

// Convert optional numeric values without converting null to zero.
const nullableNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const numberValue = Number(value);

  return Number.isFinite(numberValue) ? numberValue : null;
};

// Normalize order items.
const normalizeOrderItem = (raw: any): AdminOrderItem => ({
  itemId: Number(
    getValue(raw, "itemId", "itemid", "id") ?? 0
  ),

  productId: Number(
    getValue(raw, "productId", "productid") ?? 0
  ),

  productName:
    getValue(raw, "productName", "productname") ?? "Product",

  productSku:
    getValue(raw, "productSku", "productsku") ?? "",

  quantity: Number(raw.quantity ?? 0),

  unit: raw.unit ?? "",

  unitPrice: Number(
    getValue(raw, "unitPrice", "unitprice") ?? 0
  ),

  subtotal: Number(raw.subtotal ?? 0),
});

// Normalize orders.
const normalizeOrder = (raw: any): AdminOrder => ({
  orderId: Number(
    getValue(raw, "orderId", "orderid") ?? 0
  ),

  orderNumber:
    getValue(raw, "orderNumber", "ordernumber") ?? "",

  customerId: Number(
    getValue(raw, "customerId", "customerid") ?? 0
  ),

  customerName:
    getValue(raw, "customerName", "customername") ?? "Customer",

  customerEmail:
    getValue(raw, "customerEmail", "customeremail") ?? "",

  customerPhone:
    getValue(raw, "customerPhone", "customerphone") ?? "",

  deliveryPartnerId:
    getValue(raw, "deliveryPartnerId", "deliverypartnerid") == null
      ? null
      : Number(
          getValue(raw, "deliveryPartnerId", "deliverypartnerid")
        ),

  deliveryPartnerName:
    getValue(raw, "deliveryPartnerName", "deliverypartnername") ?? null,

  totalAmount: Number(
    getValue(raw, "totalAmount", "totalamount") ?? 0
  ),

  status: getValue(raw, "status") ?? "PLACED",

  paymentMethod:
    getValue(raw, "paymentMethod", "paymentmethod") ?? "COD",

  paymentStatus:
    getValue(raw, "paymentStatus", "paymentstatus") ?? "PENDING",

  deliveryAddress:
    getValue(raw, "deliveryAddress", "deliveryaddress") ?? "",

  orderedAt:
    getValue(
      raw,
      "orderedAt",
      "orderedat",
      "createdAt",
      "createdat"
    ) ?? "",

  deliveryLatitude: nullableNumber(
    getValue(raw, "deliveryLatitude", "deliverylatitude")
  ),

  deliveryLongitude: nullableNumber(
    getValue(raw, "deliveryLongitude", "deliverylongitude")
  ),

  deliveryAccuracyMeters: nullableNumber(
    getValue(
      raw,
      "deliveryAccuracyMeters",
      "deliveryaccuracymeters"
    )
  ),

  items: Array.isArray(raw.items)
    ? raw.items.map(normalizeOrderItem)
    : [],
});

// Normalize delivery partner response into the legacy format
// expected by the existing Orders page.
const normalizeOrderDeliveryPartner = (
  raw: any
): AdminDeliveryPartner => ({
  userid: Number(
    getValue(raw, "userId", "userid") ?? 0
  ),

  fullname:
    getValue(raw, "fullName", "fullname") ?? "",

  email: raw.email ?? "",

  phone: raw.phone ?? "",

  active: Boolean(
    getValue(raw, "isActive", "active") ?? false
  ),

  registeredat:
    getValue(raw, "registeredAt", "registeredat") ?? "",

  assignedcustomers:
    getValue(
      raw,
      "assignedOrders",
      "assignedcustomers"
    ) != null
      ? Number(
          getValue(
            raw,
            "assignedOrders",
            "assignedcustomers"
          )
        )
      : undefined,
});

// =====================================================
// ORDER MANAGEMENT
// =====================================================

// Get all admin orders with optional status filtering.
export const getAdminOrders = async (
  status?: string
): Promise<AdminOrder[]> => {
  const response = await api.get<any[]>("/admin/orders", {
    params: status && status !== "ALL" ? { status } : {},
  });

  return Array.isArray(response.data)
    ? response.data.map(normalizeOrder)
    : [];
};

// Get GPS details for an individual order.
export const getAdminOrderLocation = async (
  orderId: number
): Promise<AdminOrderLocation> => {
  const response = await api.get<AdminOrderLocation>(
    `/admin/orders/${orderId}/location`
  );

  return response.data;
};

// Update order status.
export const updateAdminOrderStatus = async (
  orderId: number,
  status: string
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/status`,
    { status }
  );

  return response.data;
};

// Get delivery partners for the existing Orders page.
// Converts the new backend camelCase response into the
// legacy lowercase format.
export const getAdminDeliveryPartners = async (): Promise<
  AdminDeliveryPartner[]
> => {
  const response = await api.get<any[]>(
    "/admin/delivery/partners"
  );

  return Array.isArray(response.data)
    ? response.data.map(normalizeOrderDeliveryPartner)
    : [];
};

// Assign a delivery partner to an order.
export const assignDeliveryPartner = async (
  orderId: number,
  partnerId: number
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/assign/${partnerId}`
  );

  return response.data;
};

// Mark COD payment as paid.
export const markCodPaymentAsPaid = async (
  orderId: number
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/cod-payment`
  );

  return response.data;
};

// =====================================================
// DELIVERY PARTNER MANAGEMENT
// =====================================================

const DELIVERY_PARTNER_API = "/admin/delivery/partner-management";

// Get all delivery partners for the management page.
export const getAdminManagedDeliveryPartners = async (): Promise<
  AdminManagedDeliveryPartner[]
> => {
  const response = await api.get<AdminManagedDeliveryPartner[]>(
    DELIVERY_PARTNER_API
  );

  return response.data;
};

// Get one delivery partner.
export const getAdminManagedDeliveryPartner = async (
  partnerId: number
): Promise<AdminManagedDeliveryPartner> => {
  const response = await api.get<AdminManagedDeliveryPartner>(
    `${DELIVERY_PARTNER_API}/${partnerId}`
  );

  return response.data;
};

// Create a new delivery partner.
export const createAdminDeliveryPartner = async (
  data: CreateDeliveryPartnerRequest
): Promise<AdminManagedDeliveryPartner> => {
  const response = await api.post<AdminManagedDeliveryPartner>(
    DELIVERY_PARTNER_API,
    data
  );

  return response.data;
};

// Update delivery partner details.
export const updateAdminDeliveryPartner = async (
  partnerId: number,
  data: UpdateDeliveryPartnerRequest
): Promise<AdminManagedDeliveryPartner> => {
  const response = await api.put<AdminManagedDeliveryPartner>(
    `${DELIVERY_PARTNER_API}/${partnerId}`,
    data
  );

  return response.data;
};

// Activate or deactivate a delivery partner.
export const updateAdminDeliveryPartnerStatus = async (
  partnerId: number,
  active: boolean
): Promise<AdminManagedDeliveryPartner> => {
  const response = await api.patch<AdminManagedDeliveryPartner>(
    `${DELIVERY_PARTNER_API}/${partnerId}/status`,
    { active }
  );

  return response.data;
};

// Reset delivery partner password.
export const resetAdminDeliveryPartnerPassword = async (
  partnerId: number,
  newPassword: string
): Promise<{ message: string }> => {
  const response = await api.patch<{ message: string }>(
    `${DELIVERY_PARTNER_API}/${partnerId}/password`,
    { newPassword }
  );

  return response.data;
};

// =====================================================
// PRODUCT MANAGEMENT
// =====================================================

// Get all products.
export const getAdminProducts = async (): Promise<AdminProduct[]> => {
  const response = await api.get<AdminProduct[]>("/admin/products");

  return response.data;
};

// Get all categories.
export const getAdminCategories = async (): Promise<AdminCategory[]> => {
  const response = await api.get<AdminCategory[]>(
    "/admin/categories"
  );

  return response.data;
};

// Create product.
export const createAdminProduct = async (
  request: AdminProductRequest
): Promise<AdminProduct> => {
  const response = await api.post<AdminProduct>(
    "/admin/products",
    request
  );

  return response.data;
};

// Update product.
export const updateAdminProduct = async (
  productId: number,
  request: AdminProductRequest
): Promise<AdminProduct> => {
  const response = await api.put<AdminProduct>(
    `/admin/products/${productId}`,
    request
  );

  return response.data;
};

// Delete product.
export const deleteAdminProduct = async (
  productId: number
) => {
  const response = await api.delete(
    `/admin/products/${productId}`
  );

  return response.data;
};

// =====================================================
// CUSTOMER MANAGEMENT
// =====================================================

// Get all customers with optional search and status filters.
export const getAdminCustomers = async (
  search?: string,
  active?: boolean
): Promise<AdminCustomer[]> => {
  const response = await api.get<AdminCustomer[]>(
    "/admin/customers",
    {
      params: {
        ...(search?.trim()
          ? { search: search.trim() }
          : {}),
        ...(active !== undefined
          ? { active }
          : {}),
      },
    }
  );

  return response.data;
};

// Get individual customer profile and saved addresses.
export const getAdminCustomerDetails = async (
  customerId: number
): Promise<AdminCustomerDetail> => {
  const response = await api.get<AdminCustomerDetail>(
    `/admin/customers/${customerId}`
  );

  return response.data;
};

// Activate or deactivate a customer account.
export const updateAdminCustomerStatus = async (
  customerId: number,
  active: boolean
): Promise<AdminCustomer> => {
  const response = await api.patch<AdminCustomer>(
    `/admin/customers/${customerId}/status`,
    { active }
  );

  return response.data;
};

// =====================================================
// DELIVERY PARTNER EARNINGS & PAYMENTS
// =====================================================

export interface PartnerEarningsSummary {
  currentRate: number;
  totalEarned: number;
  totalPaid: number;
  pendingBalance: number;
}

export interface PartnerEarningRecord {
  earningId: number;
  orderId: number;
  orderNumber: string;
  earningRate: number;
  earningAmount: number;
  earnedAt: string;
}

export interface PartnerPaymentRecord {
  paymentId: number;
  amount: number;
  paymentMethod: string;
  referenceNumber: string | null;
  notes: string | null;
  paidAt: string;
  recordedBy?: string;
}

export interface AdminPartnerEarnings {
  summary: PartnerEarningsSummary;
  earningsHistory: PartnerEarningRecord[];
  paymentHistory: PartnerPaymentRecord[];
}

export interface RecordPartnerPaymentRequest {
  amount: number;
  paymentMethod: "UPI" | "BANK_TRANSFER" | "CASH" | "OTHER";
  referenceNumber?: string;
  notes?: string;
}

// Get a partner's earnings and payment history.
export const getAdminPartnerEarnings = async (
  partnerId: number
): Promise<AdminPartnerEarnings> => {
  const response = await api.get<AdminPartnerEarnings>(
    `${DELIVERY_PARTNER_API}/${partnerId}/earnings`
  );

  return response.data;
};

// Update the earning rate for a partner.
export const updateAdminPartnerEarningRate = async (
  partnerId: number,
  earningRate: number
) => {
  const response = await api.patch(
    `${DELIVERY_PARTNER_API}/${partnerId}/earning-rate`,
    { earningRate }
  );

  return response.data;
};

// Record a payment made to a delivery partner.
export const recordAdminPartnerPayment = async (
  partnerId: number,
  request: RecordPartnerPaymentRequest
) => {
  const response = await api.post(
    `${DELIVERY_PARTNER_API}/${partnerId}/payments`,
    request
  );

  return response.data;
};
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
  items: AdminOrderItem[];
}

export interface AdminDeliveryPartner {
  userid: number;
  fullname: string;
  email: string;
  phone: string;
  active: boolean;
  registeredat: string;
  assignedcustomers?: number;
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
// RESPONSE NORMALIZATION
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

const normalizeOrderItem = (raw: any): AdminOrderItem => ({
  itemId: Number(getValue(raw, "itemId", "itemid", "id") ?? 0),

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

  items: Array.isArray(raw.items)
    ? raw.items.map(normalizeOrderItem)
    : [],
});

// =====================================================
// ORDER MANAGEMENT
// =====================================================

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

export const getAdminDeliveryPartners = async () => {
  const response = await api.get<AdminDeliveryPartner[]>(
    "/admin/delivery/partners"
  );

  return response.data;
};

export const assignDeliveryPartner = async (
  orderId: number,
  partnerId: number
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/assign/${partnerId}`
  );

  return response.data;
};

export const markCodPaymentAsPaid = async (
  orderId: number
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/cod-payment`
  );

  return response.data;
};

// =====================================================
// PRODUCT MANAGEMENT
// =====================================================

export const getAdminProducts = async (): Promise<AdminProduct[]> => {
  const response = await api.get<AdminProduct[]>("/admin/products");

  return response.data;
};

export const getAdminCategories = async (): Promise<AdminCategory[]> => {
  const response = await api.get<AdminCategory[]>(
    "/admin/categories"
  );

  return response.data;
};

export const createAdminProduct = async (
  request: AdminProductRequest
): Promise<AdminProduct> => {
  const response = await api.post<AdminProduct>(
    "/admin/products",
    request
  );

  return response.data;
};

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

// Get all customers, with optional search and status filters.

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
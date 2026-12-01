import api from "./api";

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

// Get all orders or filter by status.
export const getAdminOrders = async (status?: string) => {
  const response = await api.get<AdminOrder[]>("/admin/orders", {
    params: status && status !== "ALL" ? { status } : {},
  });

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

// Get delivery partners.
export const getAdminDeliveryPartners = async () => {
  const response = await api.get<AdminDeliveryPartner[]>(
    "/admin/delivery/partners"
  );

  return response.data;
};

// Assign delivery partner.
export const assignDeliveryPartner = async (
  orderId: number,
  partnerId: number
) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/assign/${partnerId}`
  );

  return response.data;
};

// Mark delivered COD order as paid.
export const markCodPaymentAsPaid = async (orderId: number) => {
  const response = await api.patch(
    `/admin/orders/${orderId}/cod-payment`
  );

  return response.data;
};
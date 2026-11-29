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

export const getAdminOrders = async (status?: string) => {
  const response = await api.get<AdminOrder[]>("/admin/orders", {
    params: status && status !== "ALL" ? { status } : {},
  });

  return response.data;
};

export const updateAdminOrderStatus = async (
  orderId: number,
  status: string
) => {
  const response = await api.patch(`/admin/orders/${orderId}/status`, {
    status,
  });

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
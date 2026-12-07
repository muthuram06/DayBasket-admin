import api from "./api";

export interface InventoryProduct {
  productId: number;
  productName: string;
  sku: string;
  brand: string | null;
  categoryId: number;
  categoryName: string;
  stockQuantity: number;
  unit: string;
  price: number;
  isActive: boolean;
  updatedAt: string;
}

export interface InventoryAdjustment {
  id: number;
  productId: number | null;
  productName: string;
  productSku: string | null;
  adjustmentType: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
}

export interface InventoryAdjustmentRequest {
  productId: number;
  adjustmentType: "ADD" | "REMOVE";
  quantity: number;
  reason: string;
}

export const getInventory = async (): Promise<InventoryProduct[]> => {
  const response = await api.get<InventoryProduct[]>("/admin/inventory");
  return response.data;
};

export const getInventoryAdjustments = async (
  productId?: number
): Promise<InventoryAdjustment[]> => {
  const response = await api.get<InventoryAdjustment[]>(
    "/admin/inventory/adjustments",
    {
      params: productId ? { productId } : {},
    }
  );

  return response.data;
};

export const adjustInventory = async (
  request: InventoryAdjustmentRequest
) => {
  const response = await api.post(
    "/admin/inventory/adjustments",
    request
  );

  return response.data;
};
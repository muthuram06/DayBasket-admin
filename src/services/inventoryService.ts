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
  productId: number;
  productName: string;
  productSku: string;
  adjustmentType: "ADD" | "REMOVE";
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

export interface InventoryAdjustmentResult {
  message: string;
  productId: number;
  productName: string;
  adjustmentType: "ADD" | "REMOVE";
  quantity: number;
  previousStock: number;
  newStock: number;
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
): Promise<InventoryAdjustmentResult> => {
  const response = await api.post<InventoryAdjustmentResult>(
    "/admin/inventory/adjustments",
    request
  );

  return response.data;
};
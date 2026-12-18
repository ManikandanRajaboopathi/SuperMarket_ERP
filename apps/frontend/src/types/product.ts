export type ProductUnit = 'Piece' | 'Kg' | 'Gram' | 'Litre' | 'Packet' | 'Box';

export type TaxType = 'Inclusive' | 'Exclusive';

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode: string;
  categoryId: string;
  brand?: string;
  image?: string;
  unit: ProductUnit;
  purchasePrice: number;
  sellingPrice: number;
  mrp: number;
  gstRate: number;
  taxType: TaxType;
  minStockLevel: number;
  active: boolean;
  createdAt: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  description: string;
  active: boolean;
}

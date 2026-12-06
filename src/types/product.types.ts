export type CurrencyCode = "USD" | "EUR" | "GBP" | (string & {});

export interface Product {
  id: string;
  sku: string;
  title: string;
  description: string;
  vendor: string;
  category: string;
  tags: string[];
  price: number;
  compare_at_price: number | null;
  currency: CurrencyCode;
  image_url: string;
  in_stock: boolean;
  stock_quantity: number;
  weight_grams: number;
  rating: number;
  review_count: number;
  created_at: string;
}

export interface ProductsDataset {
  products: Product[];
}

export interface ProductListResponse {
  count: number;
  products: Product[];
}

export interface SingleProductResponse {
  product: Product;
}

export type CreateProductInput = Omit<Product, "id" | "created_at"> & {
  id?: string;
  created_at?: string;
};

export type UpdateProductInput = Partial<Omit<Product, "id" | "created_at">>;

export interface ProductQueryFilters {
  category?: string;
  vendor?: string;
  tag?: string;
  in_stock?: boolean;
  min_price?: number;
  max_price?: number;
  q?: string;
}

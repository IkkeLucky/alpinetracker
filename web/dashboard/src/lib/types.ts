export type Category = { id: number; name: string };

export type Product = {
  id: number;
  name: string;
  description: string;
  price: number;
  stock: number;
  category_id: number | null;
  image_url: string | null;
  active: boolean;
};

export type ProductInput = Omit<Product, 'id'>;

/** What was paid for one unit, by product id. Products without a known cost are absent. */
export type Costs = Map<number, number>;

export type Sale = {
  id: number;
  product_id: number | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  unit_cost: number | null;
  sold_at: string;
};

export class InsufficientStockError extends Error {}

/** Everything the app needs from a backend. Implemented by supabase.ts and demo.ts. */
export type Store = {
  listCategories(): Promise<Category[]>;
  listProducts(): Promise<Product[]>;
  /** Null when it doesn't exist or isn't visible to this visitor. */
  getProduct(id: number): Promise<Product | null>;
  saveProduct(id: number | null, input: ProductInput, cost: number | null): Promise<void>;
  deleteProduct(id: number): Promise<void>;
  saveCategory(id: number | null, name: string): Promise<void>;
  deleteCategory(id: number): Promise<void>;
  /** Costs and sales are only readable by admins. */
  listCosts(): Promise<Costs>;
  /** Newest first. */
  listSales(): Promise<Sale[]>;
  /** Also lowers the stock. Throws InsufficientStockError when there isn't enough. */
  recordSale(productId: number, quantity: number, unitPrice: number): Promise<void>;
  /** Removes the sale and returns its units to the stock. */
  cancelSale(id: number): Promise<void>;
  /** Stores an already shrunk photo and returns its public URL. */
  uploadImage(image: Blob): Promise<string>;
  /** Frees the space of a photo no product uses any more. Never throws. */
  deleteImage(url: string): Promise<void>;
};

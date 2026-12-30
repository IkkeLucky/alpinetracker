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

/** Everything the app needs from a backend. Implemented by supabase.ts and demo.ts. */
export type Store = {
  listCategories(): Promise<Category[]>;
  listProducts(): Promise<Product[]>;
  /** Null when it doesn't exist or isn't visible to this visitor. */
  getProduct(id: number): Promise<Product | null>;
  saveProduct(id: number | null, input: ProductInput): Promise<void>;
  deleteProduct(id: number): Promise<void>;
  saveCategory(id: number | null, name: string): Promise<void>;
  deleteCategory(id: number): Promise<void>;
  /** Stores an already shrunk photo and returns its public URL. */
  uploadImage(image: Blob): Promise<string>;
  /** Frees the space of a photo no product uses any more. Never throws. */
  deleteImage(url: string): Promise<void>;
};

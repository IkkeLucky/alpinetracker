import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { InsufficientStockError, type Category, type Product, type Sale, type Store } from './types';

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

/** Null when the env vars aren't set; the app then runs on demo data. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

const PRODUCT_COLUMNS = 'id,name,description,price,stock,category_id,image_url,active';
const PAGE = 1000; // Supabase returns at most 1000 rows per request by default.

async function fetchAll<Row>(
  page: (from: number, to: number) => PromiseLike<{ data: unknown }>,
): Promise<Row[]> {
  const all: Row[] = [];
  for (;;) {
    const { data } = await page(all.length, all.length + PAGE - 1);
    const rows = data as Row[];
    all.push(...rows);
    if (rows.length < PAGE) return all;
  }
}

export function createSupabaseStore(db: SupabaseClient): Store {
  return {
    async listCategories() {
      const { data } = await db.from('categories').select('id,name').order('name').throwOnError();
      return data as Category[];
    },
    listProducts: () =>
      fetchAll<Product>((from, to) =>
        db.from('products').select(PRODUCT_COLUMNS).order('name').order('id').range(from, to).throwOnError(),
      ),
    async getProduct(id) {
      const { data } = await db
        .from('products')
        .select(PRODUCT_COLUMNS)
        .eq('id', id)
        .maybeSingle()
        .throwOnError();
      return data as Product | null;
    },
    async saveProduct(id, input, cost) {
      await db.rpc('save_product', { p_id: id, p_product: input, p_cost: cost }).throwOnError();
    },
    async listCosts() {
      const rows = await fetchAll<{ product_id: number; cost: number }>((from, to) =>
        db.from('product_costs').select('product_id,cost').order('product_id').range(from, to).throwOnError(),
      );
      return new Map(rows.map((r) => [r.product_id, r.cost]));
    },
    listSales: () =>
      fetchAll<Sale>((from, to) =>
        db
          .from('sales')
          .select('id,product_id,product_name,quantity,unit_price,unit_cost,sold_at')
          .order('id', { ascending: false })
          .range(from, to)
          .throwOnError(),
      ),
    async recordSale(productId, quantity, unitPrice) {
      const { error } = await db.rpc('record_sale', {
        p_product_id: productId,
        p_quantity: quantity,
        p_unit_price: unitPrice,
      });
      if (error?.message === 'insufficient_stock') throw new InsufficientStockError();
      if (error) throw error;
    },
    async cancelSale(id) {
      await db.rpc('cancel_sale', { p_sale_id: id }).throwOnError();
    },
    // .select().single() on writes: row level security silently matches zero
    // rows when the user isn't allowed, and this turns that into an error.
    async deleteProduct(id) {
      await db.from('products').delete().eq('id', id).select('id').single().throwOnError();
    },
    async saveCategory(id, name) {
      const table = db.from('categories');
      const query = id === null ? table.insert({ name }) : table.update({ name }).eq('id', id);
      await query.select('id').single().throwOnError();
    },
    async deleteCategory(id) {
      await db.from('categories').delete().eq('id', id).select('id').single().throwOnError();
    },
    async uploadImage(image) {
      const extension = image.type.split('/')[1];
      const path = `${crypto.randomUUID()}.${extension}`;
      const bucket = db.storage.from('product-images');
      const { error } = await bucket.upload(path, image, {
        contentType: image.type,
        cacheControl: '31536000', // A new photo gets a new name, so browsers can keep it.
      });
      if (error) throw error;
      return bucket.getPublicUrl(path).data.publicUrl;
    },
    async deleteImage(url) {
      const path = url.split('/product-images/')[1];
      if (!path) return;
      const { error } = await db.storage.from('product-images').remove([path]);
      if (error) console.error(error); // Only wastes a little space.
    },
  };
}

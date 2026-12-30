import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Category, Product, Store } from './types';

const url = import.meta.env.PUBLIC_SUPABASE_URL;
const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

/** Null when the env vars aren't set; the app then runs on demo data. */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null;

const PRODUCT_COLUMNS = 'id,name,description,price,stock,category_id,image_url,active';
const PAGE = 1000; // Supabase returns at most 1000 rows per request by default.

export function createSupabaseStore(db: SupabaseClient): Store {
  return {
    async listCategories() {
      const { data } = await db.from('categories').select('id,name').order('name').throwOnError();
      return data as Category[];
    },
    async listProducts() {
      const all: Product[] = [];
      for (;;) {
        const { data } = await db
          .from('products')
          .select(PRODUCT_COLUMNS)
          .order('name')
          .order('id')
          .range(all.length, all.length + PAGE - 1)
          .throwOnError();
        all.push(...(data as Product[]));
        if (data.length < PAGE) return all;
      }
    },
    async getProduct(id) {
      const { data } = await db
        .from('products')
        .select(PRODUCT_COLUMNS)
        .eq('id', id)
        .maybeSingle()
        .throwOnError();
      return data as Product | null;
    },
    // .select().single() on writes: row level security silently matches zero
    // rows when the user isn't allowed, and this turns that into an error.
    async saveProduct(id, input) {
      const table = db.from('products');
      const query = id === null ? table.insert(input) : table.update(input).eq('id', id);
      await query.select('id').single().throwOnError();
    },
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

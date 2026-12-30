import { useCallback, useEffect, useState } from 'react';
import { demoStore } from './demo';
import { createSupabaseStore, supabase } from './supabase';
import type { Category, Product } from './types';

export const isDemo = supabase === null;
export const store = supabase ? createSupabaseStore(supabase) : demoStore;

type Catalog = { products: Product[]; categories: Category[] };

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [products, categories] = await Promise.all([
        store.listProducts(),
        store.listCategories(),
      ]);
      setCatalog({ products, categories });
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { catalog, failed, reload };
}

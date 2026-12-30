import { useCallback, useEffect, useState } from 'react';
import { demoStore } from './demo';
import { createSupabaseStore, supabase } from './supabase';
import type { Category, Costs, Product, Sale } from './types';

export const isDemo = supabase === null;
export const store = supabase ? createSupabaseStore(supabase) : demoStore;

type Catalog = { products: Product[]; categories: Category[] };
export type AdminData = Catalog & { costs: Costs; sales: Sale[] };

async function loadCatalog(): Promise<Catalog> {
  const [products, categories] = await Promise.all([store.listProducts(), store.listCategories()]);
  return { products, categories };
}

async function loadAdminData(): Promise<AdminData> {
  const [catalog, costs, sales] = await Promise.all([loadCatalog(), store.listCosts(), store.listSales()]);
  return { ...catalog, costs, sales };
}

export const useCatalog = () => useLoaded(loadCatalog);
export const useAdminData = () => useLoaded(loadAdminData);

/** `load` must be a stable function, not one created during render. */
function useLoaded<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setFailed(false);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, [load]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, failed, reload };
}

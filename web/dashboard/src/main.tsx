import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/bricolage-grotesque/index.css';
import './index.css';
import Catalog from './shop/Catalog';
import ProductPage from './shop/ProductPage';
import ShopLayout from './shop/ShopLayout';

// Separate bundle: customers never download the admin site.
const Admin = lazy(() => import('./admin/Admin'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Suspense fallback={<p className="notice">Cargando…</p>}>
        <Routes>
          <Route element={<ShopLayout />}>
            <Route index element={<Catalog />} />
            <Route path="producto/:id" element={<ProductPage />} />
            <Route path="*" element={<p className="notice">Esta página no existe.</p>} />
          </Route>
          <Route path="admin" element={<Admin />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  </StrictMode>,
);

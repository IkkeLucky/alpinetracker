import { Link, Outlet } from 'react-router-dom';
import { SHOP_NAME } from '../lib/config';
import { isDemo } from '../lib/store';

export default function ShopLayout() {
  return (
    <div className="shop">
      {isDemo && <p className="demo-bar">Catálogo de muestra: productos y precios de ejemplo.</p>}
      <header className="shop-header">
        <Link to="/" className="label-logo">
          {SHOP_NAME}
        </Link>
        <Link to="/admin" className="admin-link">
          Admin
        </Link>
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

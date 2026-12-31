import { Link, Outlet, useLocation } from 'react-router-dom';
import Logo from '../Logo';
import { isDemo } from '../lib/store';

export default function ShopLayout() {
  // The full banner is for the home page; elsewhere it would push the product down.
  const isHome = useLocation().pathname === '/';

  return (
    <div className="shop">
      {isDemo && <p className="demo-bar">Catálogo de muestra: productos y precios de ejemplo.</p>}
      <header className={isHome ? 'shop-header banner' : 'shop-header'}>
        <Link to="/" className="label-logo">
          <Logo />
        </Link>
        <Link to="/admin" className="admin-link">
          Admin
        </Link>
        {isHome && (
          <img className="banner-text" src="/vuelta-al-cole.webp" alt="Vuelta al cole" width="760" height="391" />
        )}
        <img className="supplies" src="/utiles.webp" alt="" width="1443" height="755" />
      </header>
      <main>
        <Outlet />
      </main>
    </div>
  );
}

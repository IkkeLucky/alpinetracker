import { Link, useSearchParams } from 'react-router-dom';
import { formatPrice } from '../lib/config';
import { useCatalog } from '../lib/store';
import { matches } from '../lib/search';
import ProductImage from './ProductImage';

export default function Catalog() {
  const { data: catalog, failed, reload } = useCatalog();
  // In the URL so a search or category can be shared and survives "back".
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const categoryId = Number(params.get('categoria')) || null;

  const setParam = (key: string, value: string) =>
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  if (failed) {
    return (
      <div className="notice" role="alert">
        <p>No pudimos cargar los productos.</p>
        <button onClick={() => void reload()}>Reintentar</button>
      </div>
    );
  }
  if (!catalog) return <p className="notice">Cargando productos…</p>;

  // Signed-in admins receive hidden products too; the shop never shows them.
  const visible = catalog.products.filter((p) => p.active);
  const usedCategories = catalog.categories.filter((c) => visible.some((p) => p.category_id === c.id));
  const results = visible.filter(
    (p) => (!categoryId || p.category_id === categoryId) && matches(`${p.name} ${p.description}`, query),
  );

  return (
    <>
      <section className="finder">
        <h1>Todo para escribir, dibujar, coser y ordenar.</h1>
        <input
          type="search"
          aria-label="Buscar productos"
          placeholder="Buscar un producto"
          value={query}
          onChange={(e) => setParam('q', e.target.value)}
        />
        <div className="tabs" role="group" aria-label="Categorías">
          <button aria-pressed={!categoryId} onClick={() => setParam('categoria', '')}>
            Todo
          </button>
          {usedCategories.map((c) => (
            <button
              key={c.id}
              aria-pressed={categoryId === c.id}
              onClick={() => setParam('categoria', String(c.id))}
            >
              {c.name}
            </button>
          ))}
        </div>
      </section>

      {results.length === 0 ? (
        <p className="notice">
          {visible.length === 0
            ? 'Todavía no hay productos publicados.'
            : 'No hay productos que coincidan. Probá con otra palabra o categoría.'}
        </p>
      ) : (
        <ul className="grid">
          {results.map((p) => (
            <li key={p.id}>
              <Link to={`/producto/${p.id}`} className="card">
                <ProductImage product={p} />
                <h2>{p.name}</h2>
                <p className="price">{formatPrice(p.price)}</p>
                {p.stock === 0 && <p className="out">Sin stock</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

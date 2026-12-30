import { useState } from 'react';
import { formatPrice } from '../lib/config';
import { matches } from '../lib/search';
import { store, type AdminData } from '../lib/store';
import type { Product } from '../lib/types';
import ProductForm from './ProductForm';
import SaleForm from './SaleForm';

type Props = Omit<AdminData, 'sales'> & { reload: () => Promise<void> };

export default function Products({ products, categories, costs, reload }: Props) {
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [selling, setSelling] = useState<Product | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  async function remove(product: Product) {
    if (!window.confirm(`¿Eliminar "${product.name}"? No se puede deshacer.`)) return;
    try {
      await store.deleteProduct(product.id);
      if (product.image_url) await store.deleteImage(product.image_url);
      setError('');
      await reload();
    } catch (cause) {
      console.error(cause);
      setError(`No pudimos eliminar "${product.name}".`);
    }
  }

  if (selling) {
    return (
      <SaleForm
        product={selling}
        cost={costs.get(selling.id) ?? null}
        onCancel={() => setSelling(null)}
        onSaved={async () => {
          await reload();
          setSelling(null);
        }}
      />
    );
  }
  if (editing) {
    return (
      <ProductForm
        product={editing === 'new' ? null : editing}
        cost={editing === 'new' ? null : (costs.get(editing.id) ?? null)}
        categories={categories}
        onCancel={() => setEditing(null)}
        onSaved={async () => {
          await reload();
          setEditing(null);
        }}
      />
    );
  }

  const categoryName = (id: number | null) => categories.find((c) => c.id === id)?.name ?? 'Sin categoría';
  const rows = products.filter((p) => matches(p.name, query));

  return (
    <>
      <div className="toolbar">
        <h1>Productos</h1>
        <input
          type="search"
          aria-label="Buscar productos"
          placeholder="Buscar por nombre"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="primary" onClick={() => setEditing('new')}>
          Agregar producto
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {rows.length === 0 ? (
        <p className="notice">
          {products.length ? 'Ningún producto coincide.' : 'Todavía no hay productos. Agregá el primero.'}
        </p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Categoría</th>
                <th className="number">Costo</th>
                <th className="number">Precio</th>
                <th className="number">Ganancia</th>
                <th className="number">Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const cost = costs.get(p.id);
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <td>{categoryName(p.category_id)}</td>
                    <td className="number" data-label="Costo">
                      {cost === undefined ? 'Sin cargar' : formatPrice(cost)}
                    </td>
                    <td className="number" data-label="Precio">{formatPrice(p.price)}</td>
                    <td className="number" data-label="Ganancia">
                      {cost === undefined ? '–' : formatPrice(p.price - cost)}
                    </td>
                    <td className={p.stock ? 'number' : 'number out'} data-label="Stock">{p.stock}</td>
                    <td>{p.active ? 'Publicado' : 'Oculto'}</td>
                    <td className="actions">
                      <button onClick={() => setSelling(p)} disabled={p.stock === 0} aria-label={`Vender ${p.name}`}>
                        Vender
                      </button>
                      <button onClick={() => setEditing(p)} aria-label={`Editar ${p.name}`}>
                        Editar
                      </button>
                      <button className="danger" onClick={() => void remove(p)} aria-label={`Eliminar ${p.name}`}>
                        Eliminar
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

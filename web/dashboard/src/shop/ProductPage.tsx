import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatPrice } from '../lib/config';
import { store } from '../lib/store';
import type { Product } from '../lib/types';
import ProductImage from './ProductImage';

type State = Product | 'loading' | 'missing' | 'failed';

export default function ProductPage() {
  const { id } = useParams();
  const [state, setState] = useState<State>('loading');

  useEffect(() => {
    let current = true;
    const numericId = Number(id);
    const request = Number.isSafeInteger(numericId) ? store.getProduct(numericId) : Promise.resolve(null);
    request.then(
      (product) => current && setState(product?.active ? product : 'missing'),
      (error) => {
        console.error(error);
        if (current) setState('failed');
      },
    );
    return () => {
      current = false;
    };
  }, [id]);

  if (state === 'loading') return <p className="notice">Cargando…</p>;
  if (state === 'missing' || state === 'failed') {
    return (
      <div className="notice">
        <p>
          {state === 'missing'
            ? 'Este producto no está disponible.'
            : 'No pudimos cargar el producto. Recargá la página para reintentar.'}
        </p>
        <Link to="/">Ver todos los productos</Link>
      </div>
    );
  }

  return (
    <article className="detail">
      <ProductImage product={state} />
      <div>
        <Link to="/">Ver todos los productos</Link>
        <h1>{state.name}</h1>
        <p className="price">{formatPrice(state.price)}</p>
        <p className={state.stock ? 'in' : 'out'}>{state.stock ? 'Disponible' : 'Sin stock'}</p>
        <p className="description">{state.description}</p>
      </div>
    </article>
  );
}

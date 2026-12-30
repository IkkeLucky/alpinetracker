import { useState, type FormEvent } from 'react';
import { formatPrice } from '../lib/config';
import { store } from '../lib/store';
import { InsufficientStockError, type Product } from '../lib/types';

type Props = {
  product: Product;
  cost: number | null;
  onCancel: () => void;
  onSaved: () => Promise<void>;
};

export default function SaleForm({ product, cost, onCancel, onSaved }: Props) {
  const [quantity, setQuantity] = useState('1');
  const [price, setPrice] = useState(String(product.price));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const total = Number(quantity) * Number(price);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await store.recordSale(product.id, Number(quantity), Number(price));
      await onSaved();
    } catch (cause) {
      console.error(cause);
      setError(
        cause instanceof InsufficientStockError
          ? 'No hay stock suficiente. Cancelá y revisá el stock del producto.'
          : 'No pudimos registrar la venta. Intentá de nuevo.',
      );
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>Registrar venta</h1>
      <p>
        <strong>{product.name}</strong>
        <br />
        Stock actual: {product.stock}
      </p>
      <div className="pair">
        <label>
          Cantidad vendida
          <input
            type="number"
            min="1"
            max={product.stock}
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            required
            autoFocus
          />
        </label>
        <label>
          Precio por unidad
          <input
            type="number"
            inputMode="decimal"
            min="0"
            max="9999999999"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </label>
      </div>
      <dl className="totals">
        <div>
          <dt>Total</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
        <div>
          <dt>Ganancia</dt>
          <dd>{cost === null ? 'Sin costo cargado' : formatPrice(total - Number(quantity) * cost)}</dd>
        </div>
      </dl>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Registrar venta'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

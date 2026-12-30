import { useState } from 'react';
import { formatDate, formatPrice } from '../lib/config';
import { store } from '../lib/store';
import type { Sale } from '../lib/types';

const PERIODS = { all: 'Todo', month: 'Este mes', today: 'Hoy' };
type Period = keyof typeof PERIODS;

function periodStart(period: Period) {
  const now = new Date();
  if (period === 'all') return new Date(0);
  return new Date(now.getFullYear(), now.getMonth(), period === 'month' ? 1 : now.getDate());
}

const profit = (s: Sale) => (s.unit_cost === null ? null : s.quantity * (s.unit_price - s.unit_cost));

export default function Sales({ sales, reload }: { sales: Sale[]; reload: () => Promise<void> }) {
  const [period, setPeriod] = useState<Period>('all');
  const [error, setError] = useState('');

  const start = periodStart(period);
  const rows = sales.filter((s) => new Date(s.sold_at) >= start);
  const revenue = rows.reduce((sum, s) => sum + s.quantity * s.unit_price, 0);
  const units = rows.reduce((sum, s) => sum + s.quantity, 0);
  const earnings = rows.reduce((sum, s) => sum + (profit(s) ?? 0), 0);
  const withoutCost = rows.filter((s) => s.unit_cost === null).length;

  async function cancel(sale: Sale) {
    const detail = sale.product_id === null ? '' : ' Las unidades vuelven al stock.';
    if (!window.confirm(`¿Anular la venta de ${sale.quantity} × "${sale.product_name}"?${detail}`)) return;
    try {
      await store.cancelSale(sale.id);
      setError('');
      await reload();
    } catch (cause) {
      console.error(cause);
      setError('No pudimos anular la venta.');
    }
  }

  return (
    <>
      <div className="toolbar">
        <h1>Ventas</h1>
        <div className="tabs" role="group" aria-label="Período">
          {(Object.keys(PERIODS) as Period[]).map((key) => (
            <button key={key} aria-pressed={period === key} onClick={() => setPeriod(key)}>
              {PERIODS[key]}
            </button>
          ))}
        </div>
      </div>
      <dl className="totals">
        <div>
          <dt>Ganancia</dt>
          <dd>{formatPrice(earnings)}</dd>
        </div>
        <div>
          <dt>Total vendido</dt>
          <dd>{formatPrice(revenue)}</dd>
        </div>
        <div>
          <dt>Unidades vendidas</dt>
          <dd>{units}</dd>
        </div>
      </dl>
      {withoutCost > 0 && (
        <p className="hint">
          La ganancia no incluye {withoutCost === 1 ? '1 venta' : `${withoutCost} ventas`} de productos que no
          tenían el costo cargado.
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      {rows.length === 0 ? (
        <p className="notice">
          {sales.length
            ? 'No hay ventas en este período.'
            : 'Todavía no hay ventas. Registrá la primera con el botón Vender, en Productos.'}
        </p>
      ) : (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Fecha</th>
                <th className="number">Cantidad</th>
                <th className="number">Precio</th>
                <th className="number">Total</th>
                <th className="number">Ganancia</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const earned = profit(s);
                return (
                  <tr key={s.id}>
                    <td>{s.product_name}</td>
                    <td>{formatDate(s.sold_at)}</td>
                    <td className="number" data-label="Cantidad">{s.quantity}</td>
                    <td className="number" data-label="Precio">{formatPrice(s.unit_price)}</td>
                    <td className="number" data-label="Total">{formatPrice(s.quantity * s.unit_price)}</td>
                    <td className="number" data-label="Ganancia">
                      {earned === null ? 'Sin costo' : formatPrice(earned)}
                    </td>
                    <td className="actions">
                      <button className="danger" onClick={() => void cancel(s)} aria-label={`Anular venta de ${s.product_name}`}>
                        Anular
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

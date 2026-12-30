import { useState, type FormEvent } from 'react';
import { store } from '../lib/store';
import { shrinkImage } from '../lib/shrinkImage';
import type { Category, Product } from '../lib/types';

type Props = {
  product: Product | null;
  cost: number | null;
  categories: Category[];
  onCancel: () => void;
  onSaved: () => Promise<void>;
};

export default function ProductForm({ product, cost, categories, onCancel, onSaved }: Props) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key)).trim();
    const name = text('name');
    const photo = form.get('image') as File;
    const oldUrl = product?.image_url ?? null;

    if (!name) return setError('Escribí el nombre del producto.');

    setBusy(true);
    setError('');
    let image: Blob | null = null;
    if (photo.size > 0) {
      try {
        image = await shrinkImage(photo);
      } catch (cause) {
        console.error(cause);
        setError('No pudimos leer la foto. Probá con otra, en formato JPG o PNG.');
        setBusy(false);
        return;
      }
    }

    let newUrl: string | null = null;
    try {
      if (image) newUrl = await store.uploadImage(image);
      const image_url = newUrl ?? (form.get('remove-image') ? null : oldUrl);
      const input = {
        name,
        description: text('description'),
        price: Number(form.get('price')),
        stock: Number(form.get('stock')),
        category_id: Number(form.get('category')) || null,
        image_url,
        active: form.get('active') !== null,
      };
      await store.saveProduct(product?.id ?? null, input, text('cost') ? Number(text('cost')) : null);
      if (oldUrl && oldUrl !== image_url) await store.deleteImage(oldUrl);
      await onSaved();
    } catch (cause) {
      console.error(cause);
      if (newUrl) await store.deleteImage(newUrl);
      setError('No pudimos guardar el producto. Intentá de nuevo.');
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>{product ? 'Editar producto' : 'Agregar producto'}</h1>
      <label>
        Nombre
        <input name="name" defaultValue={product?.name} maxLength={120} required />
      </label>
      <label>
        Descripción
        <textarea name="description" defaultValue={product?.description} rows={4} />
      </label>
      <div className="pair">
        <label>
          Costo por unidad (solo lo ve el administrador)
          <input
            name="cost"
            type="number"
            inputMode="decimal"
            min="0"
            max="9999999999"
            step="0.01"
            defaultValue={cost ?? undefined}
          />
        </label>
        <label>
          Precio de venta
          <input
            name="price"
            type="number"
            inputMode="decimal"
            min="0"
            max="9999999999"
            step="0.01"
            defaultValue={product?.price}
            required
          />
        </label>
        <label>
          Stock
          <input name="stock" type="number" min="0" max="2147483647" step="1" defaultValue={product?.stock ?? 0} required />
        </label>
      </div>
      <label>
        Categoría
        <select name="category" defaultValue={product?.category_id ?? ''}>
          <option value="">Sin categoría</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {product?.image_url && (
        <div className="current-image">
          <img src={product.image_url} alt="Foto actual" />
          <label className="check">
            <input name="remove-image" type="checkbox" /> Quitar foto
          </label>
        </div>
      )}
      <label>
        {product?.image_url ? 'Cambiar foto' : 'Foto'} (se achica sola antes de subirla)
        <input name="image" type="file" accept="image/*" />
      </label>
      <label className="check">
        <input name="active" type="checkbox" defaultChecked={product?.active ?? true} /> Publicado en la tienda
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions">
        <button className="primary" disabled={busy}>
          {busy ? 'Guardando…' : 'Guardar'}
        </button>
        <button type="button" onClick={onCancel} disabled={busy}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

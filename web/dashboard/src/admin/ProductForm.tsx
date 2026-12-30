import { useState, type FormEvent } from 'react';
import { store } from '../lib/store';
import type { Category, Product } from '../lib/types';

// Same limits as the product-images bucket in supabase/schema.sql.
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

type Props = {
  product: Product | null;
  categories: Category[];
  onCancel: () => void;
  onSaved: () => Promise<void>;
};

export default function ProductForm({ product, categories, onCancel, onSaved }: Props) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const text = (key: string) => String(form.get(key)).trim();
    const name = text('name');
    const image = form.get('image') as File;

    if (!name) return setError('Escribí el nombre del producto.');
    if (image.size > 0 && !IMAGE_TYPES.includes(image.type)) {
      return setError('La foto tiene que ser JPG, PNG o WebP.');
    }
    if (image.size > MAX_IMAGE_BYTES) return setError('La foto no puede pesar más de 5 MB.');

    setBusy(true);
    setError('');
    try {
      let image_url = form.get('remove-image') ? null : (product?.image_url ?? null);
      if (image.size > 0) image_url = await store.uploadImage(image);
      await store.saveProduct(product?.id ?? null, {
        name,
        description: text('description'),
        price: Number(form.get('price')),
        stock: Number(form.get('stock')),
        category_id: Number(form.get('category')) || null,
        image_url,
        active: form.get('active') !== null,
      });
      await onSaved();
    } catch (cause) {
      console.error(cause);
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
          Precio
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
        {product?.image_url ? 'Cambiar foto' : 'Foto'} (JPG, PNG o WebP, hasta 5 MB)
        <input name="image" type="file" accept={IMAGE_TYPES.join(',')} />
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

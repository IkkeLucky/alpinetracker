import { useState, type FormEvent } from 'react';
import { store } from '../lib/store';
import type { Category, Product } from '../lib/types';

type Props = { products: Product[]; categories: Category[]; reload: () => Promise<void> };

export default function Categories({ products, categories, reload }: Props) {
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>, failure: string) {
    try {
      await action();
      setError('');
      await reload();
      return true;
    } catch (cause) {
      console.error(cause);
      setError(failure);
      return false;
    }
  }

  async function save(event: FormEvent<HTMLFormElement>, id: number | null) {
    event.preventDefault();
    const form = event.currentTarget;
    const name = String(new FormData(form).get('name')).trim();
    if (!name) return setError('Escribí el nombre de la categoría.');
    if (categories.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
      return setError(`Ya existe la categoría "${name}".`);
    }
    const saved = await run(() => store.saveCategory(id, name), 'No pudimos guardar la categoría.');
    if (saved && id === null) form.reset();
  }

  function remove(category: Category, count: number) {
    const detail = count ? ` Sus productos (${count}) quedarán sin categoría.` : '';
    if (!window.confirm(`¿Eliminar la categoría "${category.name}"?${detail}`)) return;
    void run(() => store.deleteCategory(category.id), 'No pudimos eliminar la categoría.');
  }

  return (
    <div className="categories">
      <h1>Categorías</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <form className="row" onSubmit={(e) => void save(e, null)}>
        <input name="name" aria-label="Nueva categoría" placeholder="Nueva categoría" maxLength={60} required />
        <button className="primary">Agregar</button>
      </form>
      {categories.map((c) => {
        const count = products.filter((p) => p.category_id === c.id).length;
        return (
          <form key={c.id} className="row" onSubmit={(e) => void save(e, c.id)}>
            <input name="name" aria-label={`Nombre de ${c.name}`} defaultValue={c.name} maxLength={60} required />
            <span className="count">{count === 1 ? '1 producto' : `${count} productos`}</span>
            <button>Guardar</button>
            <button type="button" className="danger" onClick={() => remove(c, count)}>
              Eliminar
            </button>
          </form>
        );
      })}
    </div>
  );
}

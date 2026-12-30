import type { SupabaseClient } from '@supabase/supabase-js';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SHOP_NAME } from '../lib/config';
import { supabase } from '../lib/supabase';
import Categories from './Categories';
import Products from './Products';
import Sales from './Sales';
import { useAdminData } from '../lib/store';

export default function Admin() {
  return supabase ? <Gate db={supabase} /> : <Panel />;
}

type Access = 'loading' | 'signed-out' | 'denied' | 'admin' | 'failed';

// Only decides what to show. The real protection is row level security in
// supabase/schema.sql, which rejects writes from anyone who isn't an admin.
function Gate({ db }: { db: SupabaseClient }) {
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [access, setAccess] = useState<Access>('loading');

  useEffect(() => {
    const { data } = db.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, [db]);

  useEffect(() => {
    if (userId === undefined) return;
    if (userId === null) {
      setAccess('signed-out');
      return;
    }
    let current = true;
    setAccess('loading');
    void db.rpc('is_admin').then(({ data, error }) => {
      if (current) setAccess(error ? 'failed' : data ? 'admin' : 'denied');
    });
    return () => {
      current = false;
    };
  }, [db, userId]);

  const signOut = () => void db.auth.signOut({ scope: 'local' });

  if (access === 'admin') return <Panel onSignOut={signOut} />;
  if (access === 'signed-out') return <Login db={db} />;
  if (access === 'loading') return <p className="notice">Cargando…</p>;
  return (
    <div className="notice" role="alert">
      <p>
        {access === 'denied'
          ? 'Esta cuenta no tiene permiso de administración.'
          : 'No pudimos verificar tu cuenta. Recargá la página para reintentar.'}
      </p>
      <button onClick={signOut}>Cerrar sesión</button>
    </div>
  );
}

function Login({ db }: { db: SupabaseClient }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError('');
    const { error } = await db.auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    });
    setBusy(false);
    if (error) {
      setError(
        error.code === 'invalid_credentials'
          ? 'El correo o la contraseña no son correctos.'
          : 'No pudimos iniciar sesión. Intentá de nuevo en unos minutos.',
      );
    }
  }

  return (
    <form className="login form" onSubmit={submit}>
      <h1>Administración</h1>
      <label>
        Correo electrónico
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label>
        Contraseña
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}

function Panel({ onSignOut }: { onSignOut?: () => void }) {
  const [tab, setTab] = useState<'products' | 'sales' | 'categories'>('products');
  const { data, failed, reload } = useAdminData();

  return (
    <div className="admin">
      {!onSignOut && (
        <p className="demo-bar">
          Modo de muestra: sin contraseña y sin guardar. Los cambios se pierden al recargar.
        </p>
      )}
      <header className="admin-header">
        <strong>{SHOP_NAME}</strong>
        <nav className="tabs">
          <button aria-pressed={tab === 'products'} onClick={() => setTab('products')}>
            Productos
          </button>
          <button aria-pressed={tab === 'sales'} onClick={() => setTab('sales')}>
            Ventas
          </button>
          <button aria-pressed={tab === 'categories'} onClick={() => setTab('categories')}>
            Categorías
          </button>
        </nav>
        <Link to="/">Ver tienda</Link>
        {onSignOut && <button onClick={onSignOut}>Cerrar sesión</button>}
      </header>
      <main>
        {failed && (
          <div className="error" role="alert">
            No pudimos cargar los datos. <button onClick={() => void reload()}>Reintentar</button>
          </div>
        )}
        {!data && !failed && <p className="notice">Cargando…</p>}
        {data && tab === 'products' && <Products {...data} reload={reload} />}
        {data && tab === 'sales' && <Sales sales={data.sales} reload={reload} />}
        {data && tab === 'categories' && <Categories {...data} reload={reload} />}
      </main>
    </div>
  );
}

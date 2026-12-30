-- LibreriaApp: Supabase schema.
-- Run in the project's SQL Editor. Safe to re-run.
-- Then make yourself an admin: see "Supabase setup" in README.md.

create table if not exists public.categories (
  id bigint generated always as identity primary key,
  name text not null unique check (length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id bigint generated always as identity primary key,
  name text not null check (length(trim(name)) between 1 and 120),
  description text not null default '',
  price numeric(12, 2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  category_id bigint references public.categories (id) on delete set null,
  image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_id_idx on public.products (category_id);

-- Who may use the admin site. Rows are only ever added from the SQL Editor:
-- there is deliberately no policy letting the app write here.
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- security definer: reads the admins table, which clients cannot see.
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.admins enable row level security;

-- Explicit grants, so this doesn't depend on the project's default privileges.
-- Row level security below decides which rows each request can touch.
revoke all on public.admins from anon, authenticated;
revoke all on public.categories, public.products from anon, authenticated;
grant select on public.categories, public.products to anon, authenticated;
grant insert, update, delete on public.categories, public.products to authenticated;
grant execute on function public.is_admin() to anon, authenticated;

drop policy if exists "anyone reads categories" on public.categories;
create policy "anyone reads categories" on public.categories
  for select using (true);
drop policy if exists "admins write categories" on public.categories;
create policy "admins write categories" on public.categories
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "anyone reads active products" on public.products;
create policy "anyone reads active products" on public.products
  for select using (active or (select public.is_admin()));
drop policy if exists "admins write products" on public.products;
create policy "admins write products" on public.products
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Product photos: public to view, admins only to upload. 5 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admins manage product images" on storage.objects;
create policy "admins manage product images" on storage.objects
  for all to authenticated
  using (bucket_id = 'product-images' and (select public.is_admin()))
  with check (bucket_id = 'product-images' and (select public.is_admin()));

-- Starter categories, only when there are none yet.
insert into public.categories (name)
select unnest(array['Cuadernos', 'Escritura', 'Arte', 'Carpetas y archivo', 'Mochilas', 'Oficina'])
where not exists (select 1 from public.categories);

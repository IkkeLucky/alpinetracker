-- C&H Librería Variedades: Supabase schema.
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

-- Costs and sales. Kept out of the products table because everything in there
-- can be read by any visitor; these are for admins only.
create table if not exists public.product_costs (
  product_id bigint primary key references public.products (id) on delete cascade,
  cost numeric(12, 2) not null check (cost >= 0)
);

-- Name, price and cost are copied at the time of the sale, so past earnings
-- stay the same when prices change or a product is deleted.
create table if not exists public.sales (
  id bigint generated always as identity primary key,
  product_id bigint references public.products (id) on delete set null,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12, 2) not null check (unit_price >= 0),
  unit_cost numeric(12, 2) check (unit_cost >= 0), -- null: cost not known
  sold_at timestamptz not null default now()
);

create index if not exists sales_product_id_idx on public.sales (product_id);

alter table public.product_costs enable row level security;
alter table public.sales enable row level security;
revoke all on public.product_costs, public.sales from anon, authenticated;
grant select, insert, update, delete on public.product_costs, public.sales to authenticated;

drop policy if exists "admins manage costs" on public.product_costs;
create policy "admins manage costs" on public.product_costs
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admins manage sales" on public.sales;
create policy "admins manage sales" on public.sales
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- The functions below run with the caller's own permissions, so the policies
-- above still apply. Each one does all of its changes or none.

-- Creates (p_id null) or updates a product together with its cost.
create or replace function public.save_product(p_id bigint, p_product jsonb, p_cost numeric)
returns bigint language plpgsql set search_path = '' as $$
declare
  v_id bigint;
begin
  if p_id is null then
    insert into public.products (name, description, price, stock, category_id, image_url, active)
    values (p_product->>'name', p_product->>'description', (p_product->>'price')::numeric,
            (p_product->>'stock')::integer, (p_product->>'category_id')::bigint,
            p_product->>'image_url', (p_product->>'active')::boolean)
    returning id into v_id;
  else
    update public.products set
      name = p_product->>'name',
      description = p_product->>'description',
      price = (p_product->>'price')::numeric,
      stock = (p_product->>'stock')::integer,
      category_id = (p_product->>'category_id')::bigint,
      image_url = p_product->>'image_url',
      active = (p_product->>'active')::boolean
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'product_not_found';
    end if;
  end if;

  if p_cost is null then
    delete from public.product_costs where product_id = v_id;
  else
    insert into public.product_costs (product_id, cost) values (v_id, p_cost)
    on conflict (product_id) do update set cost = excluded.cost;
  end if;
  return v_id;
end;
$$;

-- Records a sale and takes it out of the stock.
create or replace function public.record_sale(p_product_id bigint, p_quantity integer, p_unit_price numeric)
returns void language plpgsql set search_path = '' as $$
declare
  v_name text;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'invalid_quantity';
  end if;
  update public.products set stock = stock - p_quantity
  where id = p_product_id and stock >= p_quantity
  returning name into v_name;
  if v_name is null then
    raise exception 'insufficient_stock';
  end if;
  insert into public.sales (product_id, product_name, quantity, unit_price, unit_cost)
  values (p_product_id, v_name, p_quantity, p_unit_price,
          (select cost from public.product_costs where product_id = p_product_id));
end;
$$;

-- Removes a sale entered by mistake and puts its stock back.
create or replace function public.cancel_sale(p_sale_id bigint)
returns void language plpgsql set search_path = '' as $$
declare
  v_sale public.sales;
begin
  delete from public.sales where id = p_sale_id returning * into v_sale;
  if v_sale.id is null then
    raise exception 'sale_not_found';
  end if;
  update public.products set stock = stock + v_sale.quantity where id = v_sale.product_id;
end;
$$;

revoke execute on function public.save_product(bigint, jsonb, numeric) from public, anon;
revoke execute on function public.record_sale(bigint, integer, numeric) from public, anon;
revoke execute on function public.cancel_sale(bigint) from public, anon;
grant execute on function public.save_product(bigint, jsonb, numeric) to authenticated;
grant execute on function public.record_sale(bigint, integer, numeric) to authenticated;
grant execute on function public.cancel_sale(bigint) to authenticated;

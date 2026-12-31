# C&H Librería Variedades

Online catalogue for a stationery and haberdashery shop, with an admin site for the owner.

- `/`: the shop. Customers browse, filter by category, search, and open a product.
- `/admin`: the owner signs in and manages products (price, stock, photo, published or
  hidden) and categories. It also holds what each product cost, records sales by hand
  (which lowers the stock), and shows the earnings. Costs and sales are visible to admins only.

There is no cart, ordering or payment yet.

This repository is public: never commit price lists or import files that contain costs.

```
web/dashboard/    The web app: shop and admin (React, Vite, TypeScript)
supabase/         Database schema: tables, permissions, photo storage
```

The app still lives in `web/dashboard` because the existing Vercel project may be pointed at
that folder. Move it only together with Vercel's "Root Directory" setting.

## Run it

```sh
cd web/dashboard
npm install
npm run dev
```

Without Supabase settings it runs on sample data: the admin site needs no password and
changes disappear on reload.

Shop name, currency, number format, and the default markup and rounding of prices are in `web/dashboard/src/lib/config.ts`. The logo is
`web/dashboard/public/logo.svg`; the page title and link preview are in `web/dashboard/index.html`,
which also holds the site's address: update it there if the domain changes. The home page banner is
`utiles.webp` and `vuelta-al-cole.webp` in the same folder as the logo.

## Supabase setup

1. In the project's SQL Editor, run `supabase/schema.sql`. Run it again whenever it changes: it
   keeps existing data.
2. Reusing the old Alpine Tracker project? Also run `supabase/remove-alpine-tables.sql`. It
   permanently deletes the old tables, which anyone with the public key could edit.
3. Authentication -> Users -> Add user: create the owner's account with a password.
4. Make that account an admin, in the SQL Editor:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'owner@example.com';
   ```

5. Copy the project URL and the anon / publishable key (never the service_role / secret key)
   into `web/dashboard/.env.local` (see `.env.example`), and into Vercel's environment
   variables under the same names. Redeploy after changing them.

Permissions are enforced by the database (row level security), not by the web page: visitors
can only read published products, and only accounts in `admins` can change anything.

import { InsufficientStockError, type Category, type Costs, type Product, type Sale, type Store } from './types';

// Sample catalogue used until Supabase is connected. Lives in memory only:
// edits made in the admin site disappear on reload.
let categories: Category[] = [
  { id: 1, name: 'Cuadernos' },
  { id: 2, name: 'Escritura' },
  { id: 3, name: 'Arte' },
  { id: 4, name: 'Carpetas y archivo' },
  { id: 5, name: 'Mochilas' },
  { id: 6, name: 'Oficina' },
];

const sample: [string, string, number, number, number][] = [
  ['Cuaderno tapa dura rayado', '48 hojas, papel de 90 g. Tapa forrada.', 6200, 34, 1],
  ['Cuaderno espiral A4 cuadriculado', '84 hojas microperforadas.', 7900, 18, 1],
  ['Repuesto de hojas N.º 3', '96 hojas rayadas con banda reforzada.', 4800, 0, 1],
  ['Lapicera azul trazo medio', 'Bolígrafo de 1 mm, tinta azul.', 650, 210, 2],
  ['Lápiz negro HB', 'Mina resistente, cuerpo hexagonal.', 480, 160, 2],
  ['Resaltadores pastel x 6', 'Punta biselada, seis colores.', 9800, 12, 2],
  ['Lápices de colores x 24', 'Mina blanda, colores intensos.', 14500, 22, 3],
  ['Témperas x 10', 'Potes de 8 ml, lavables.', 8300, 9, 3],
  ['Carpeta N.º 3 con ganchos', 'Tapa de cartón plastificado, tres anillos.', 8900, 15, 4],
  ['Folios A4 x 50', 'Transparentes, perforación universal.', 5400, 40, 4],
  ['Mochila escolar 20 L', 'Dos compartimentos y bolsillo para botella.', 48900, 6, 5],
  ['Abrochadora de escritorio', 'Usa broches 24/6, hasta 20 hojas.', 11200, 11, 6],
];

let products: Product[] = sample.map(([name, description, price, stock, category_id], i) => ({
  id: i + 1,
  name,
  description,
  price,
  stock,
  category_id,
  image_url: null,
  active: true,
}));

const costs: Costs = new Map(products.map((p) => [p.id, Math.round(p.price / 1.4)]));
let sales: Sale[] = [];

const nextId = (rows: { id: number }[]) => Math.max(0, ...rows.map((r) => r.id)) + 1;
const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'es');

export const demoStore: Store = {
  listCategories: async () => [...categories].sort(byName),
  listProducts: async () => [...products].sort(byName),
  getProduct: async (id) => products.find((p) => p.id === id) ?? null,
  async saveProduct(id, input, cost) {
    const saved = { ...input, id: id ?? nextId(products) };
    products = [...products.filter((p) => p.id !== saved.id), saved];
    if (cost === null) costs.delete(saved.id);
    else costs.set(saved.id, cost);
  },
  listCosts: async () => new Map(costs),
  listSales: async () => sales,
  async recordSale(productId, quantity, unitPrice) {
    const product = products.find((p) => p.id === productId);
    if (!product || product.stock < quantity) throw new InsufficientStockError();
    products = products.map((p) => (p.id === productId ? { ...p, stock: p.stock - quantity } : p));
    const sale = {
      id: nextId(sales),
      product_id: productId,
      product_name: product.name,
      quantity,
      unit_price: unitPrice,
      unit_cost: costs.get(productId) ?? null,
      sold_at: new Date().toISOString(),
    };
    sales = [sale, ...sales];
  },
  async cancelSale(id) {
    const sale = sales.find((s) => s.id === id);
    if (!sale) return;
    sales = sales.filter((s) => s.id !== id);
    products = products.map((p) =>
      p.id === sale.product_id ? { ...p, stock: p.stock + sale.quantity } : p,
    );
  },
  async deleteProduct(id) {
    products = products.filter((p) => p.id !== id);
  },
  async saveCategory(id, name) {
    categories =
      id === null
        ? [...categories, { id: nextId(categories), name }]
        : categories.map((c) => (c.id === id ? { id, name } : c));
  },
  async deleteCategory(id) {
    categories = categories.filter((c) => c.id !== id);
    products = products.map((p) => (p.category_id === id ? { ...p, category_id: null } : p));
  },
  uploadImage: async (image) => URL.createObjectURL(image),
  deleteImage: async (url) => URL.revokeObjectURL(url),
};

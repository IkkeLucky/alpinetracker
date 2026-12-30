// Shop-wide settings. Change these for the real shop.
export const SHOP_NAME = 'C&H Librería Variedades';
const LOCALE = 'es-AR';
const CURRENCY = 'ARS';

const priceFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });

export const formatPrice = (price: number) => priceFormat.format(price);

const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

// Added to a product's cost to suggest its sale price. Exceptions go by category
// name, so renaming the category in the admin site means updating it here too.
const DEFAULT_MARKUP_PERCENT = 40;
const CATEGORY_MARKUP_PERCENT = new Map([['mercería', 100]]);

export const defaultMarkup = (categoryName = '') =>
  CATEGORY_MARKUP_PERCENT.get(categoryName.trim().toLowerCase()) ?? DEFAULT_MARKUP_PERCENT;

const ROUND_UP_TO = 100; // Like the shop's price list: 4274 -> 4300. Use 1 for whole pesos.

/** Cost plus the markup, always rounded up. */
export function salePrice(cost: number, markupPercent: number) {
  // Whole numbers until the division: 110 * 1.4 is 154.00000000000003, which would round up to 155.
  const scaled = Math.round(cost * 100) * Math.round((100 + markupPercent) * 100);
  return Math.ceil(scaled / (1_000_000 * ROUND_UP_TO)) * ROUND_UP_TO;
}

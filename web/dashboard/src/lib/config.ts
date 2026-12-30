// Shop-wide settings. Change these for the real shop.
export const SHOP_NAME = 'C&H Librería Variedades';
const LOCALE = 'es-AR';
const CURRENCY = 'ARS';

const priceFormat = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });

export const formatPrice = (price: number) => priceFormat.format(price);

const dateFormat = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

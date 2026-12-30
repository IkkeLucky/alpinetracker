import type { Product } from '../lib/types';

/** The product photo, or a plain notebook drawing until one is uploaded. */
export default function ProductImage({ product }: { product: Product }) {
  if (product.image_url) {
    return <img className="product-image" src={product.image_url} alt={product.name} loading="lazy" />;
  }
  return (
    <div className={`product-image placeholder tone-${(product.category_id ?? 0) % 6}`} aria-hidden="true">
      <svg viewBox="0 0 120 120">
        <rect x="30" y="16" width="62" height="88" rx="5" fill="currentColor" />
        <path d="M40 16v88" stroke="#fff" strokeOpacity=".35" strokeWidth="2" />
        <rect x="49" y="32" width="34" height="22" rx="2" fill="#fff" />
        <path d="M54 40h24M54 46h15" stroke="currentColor" strokeWidth="2" />
      </svg>
    </div>
  );
}

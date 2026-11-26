import type { Product } from '../types/product';

interface ProductCardProps {
  product: Product;
}

const priceFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function ProductCard({
  product,
}: ProductCardProps) {
  return (
    <article className="product-card">
      <span className="segment">
        Segment {product.segment}
      </span>

      <h2>{product.name}</h2>

      <p>{product.description}</p>

      <strong className="product-price">
        {priceFormatter.format(product.price / 100)}
      </strong>
    </article>
  );
}
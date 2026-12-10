import { Link } from 'react-router';
import type { ProductListItem } from '@/api/ecommerce-api';
import { ProductGrid } from '@/components/product-grid';
import { Reveal } from '@/components/motion-primitives';

export function Essentials({ products, error }: { products: ProductListItem[]; error?: boolean }) {
	return (
		<section id="essentials" className="section-rail">
			<Reveal className="section-heading">
				<div>
					<p className="eyebrow">SMALL RITUALS. BIG FEEL-GOOD ENERGY.</p>
					<h2>Your everyday essentials.</h2>
				</div>
				<Link to="/shop" className="text-link">
					Shop the full edit ↗
				</Link>
			</Reveal>
			{error ? (
				<p role="status">The collection is temporarily unavailable. Please try again shortly.</p>
			) : products.length ? (
				<ProductGrid products={products.slice(0, 4)} />
			) : (
				<p>Our new collection is coming soon.</p>
			)}
		</section>
	);
}

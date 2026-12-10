import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import type { Category, ProductListItem } from '@/api/ecommerce-api';
import { productCategory } from '@/lib/product-category';
import { fadeUpVariants, staggerContainerVariants } from '@/components/motion-primitives';

export function ProductGrid({
	products,
	categories = [],
}: {
	products: ProductListItem[];
	categories?: Category[];
}) {
	const visible = products.filter(p => p.url_handle && p.type.value !== 'subscription');
	return (
		<motion.div
			className="product-grid"
			variants={staggerContainerVariants}
			initial="hidden"
			whileInView="visible"
			viewport={{ once: true, amount: 0.1 }}
		>
			{visible.map((p, i) => (
				<motion.div key={p.id} variants={fadeUpVariants}>
					<Link to={`/product/${p.url_handle}`} className="product-card">
						<div className="product-image">
							{p.image ? <img src={p.image} alt={p.title} loading="lazy" /> : <span>Eeha</span>}
							<span className="product-index">{String(i + 1).padStart(2, '0')}</span>
							{p.ribbon_text && <span className="product-ribbon">{p.ribbon_text}</span>}
							<span className="product-arrow">
								<ArrowUpRight size={18} />
							</span>
						</div>
						<p className="eyebrow">{productCategory(p, categories)}</p>
						<div className="product-title">
							<h3>{p.title}</h3>
							<span>
								{p.variants.length && p.variants.every(v => v.donation)
									? 'Choose amount'
									: p.price_formatted}
							</span>
						</div>
						{!p.purchasable && <small className="product-unavailable">Currently unavailable</small>}
					</Link>
				</motion.div>
			))}
		</motion.div>
	);
}

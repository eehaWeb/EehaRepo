import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { Droplets, Waves, Shirt, Sparkles, ArrowUpRight } from 'lucide-react';
import type { Category } from '@/api/ecommerce-api';
import { getRootCategories } from '@/lib/category-hierarchy';
import { fadeUpVariants, staggerContainerVariants } from '@/components/motion-primitives';

const icons = [Droplets, Waves, Sparkles, Shirt];

export function CategoryEdit({ categories = [] }: { categories?: Category[] }) {
	const roots = getRootCategories(categories);
	return (
		<motion.section
			className="category-edit"
			variants={staggerContainerVariants}
			initial="hidden"
			whileInView="visible"
			viewport={{ once: true, amount: 0.15 }}
		>
			<motion.div className="category-heading" variants={fadeUpVariants}>
				<p className="eyebrow">WAYS TO FEEL LIKE YOU</p>
				<h2>
					Good things.
					<br />
					From head to toe.
				</h2>
				<p>Less searching. More finding what feels right.</p>
			</motion.div>
			<motion.div className="category-links" variants={staggerContainerVariants}>
				{roots.map((category, i) => {
					const Icon = icons[i % icons.length];
					return (
						<motion.div key={category.id} variants={fadeUpVariants}>
							<Link to={`/shop?category=${encodeURIComponent(category.title)}`}>
								<span className="category-number">{String(i + 1).padStart(2, '0')}</span>
								<span className="category-icon-badge" aria-hidden="true">
									<Icon size={22} strokeWidth={1.6} />
								</span>
								<div>
									<h3>{category.title}</h3>
									<p>Explore the {category.title.toLowerCase()} edit.</p>
								</div>
								<ArrowUpRight className="category-arrow" size={20} />
							</Link>
						</motion.div>
					);
				})}
			</motion.div>
		</motion.section>
	);
}

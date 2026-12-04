import { Link } from 'react-router';
import { Droplets, Waves, Shirt, Sparkles, ArrowUpRight } from 'lucide-react';
import type { Category } from '@/api/ecommerce-api';
import { getRootCategories } from '@/lib/category-hierarchy';

const icons = [Droplets, Waves, Sparkles, Shirt];

export function CategoryEdit({ categories = [] }: { categories?: Category[] }) {
	const roots = getRootCategories(categories);
	return (
		<section className="category-edit">
			<div className="category-heading">
				<p className="eyebrow">WAYS TO FEEL LIKE YOU</p>
				<h2>
					Good things.
					<br />
					From head to toe.
				</h2>
				<p>Less searching. More finding what feels right.</p>
			</div>
			<div className="category-links">
				{roots.map((category, i) => {
					const Icon = icons[i % icons.length];
					return (
						<Link key={category.id} to={`/shop?category=${encodeURIComponent(category.title)}`}>
							<span className="category-number">{String(i + 1).padStart(2, '0')}</span>
							<Icon size={29} strokeWidth={1.3} />
							<div>
								<h3>{category.title}</h3>
								<p>Explore the {category.title.toLowerCase()} edit.</p>
							</div>
							<ArrowUpRight />
						</Link>
					);
				})}
			</div>
		</section>
	);
}

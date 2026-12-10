import { Form, useSearchParams } from 'react-router';
import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Category, ProductListItem } from '@/api/ecommerce-api';
import { ProductGrid } from '@/components/product-grid';
import { Search } from 'lucide-react';
import { getChildCategories, getRootCategories, parseCategory, productMatchesCategory } from '@/lib/category-hierarchy';
import { EASE_PREMIUM } from '@/components/motion-primitives';

export function Catalogue({ products, categories = [], error }: { products: ProductListItem[]; categories?: Category[]; error?: boolean }) {
	const [params, setParams] = useSearchParams();
	const category = params.get('category') || 'All';
	const query = params.get('q') || '';
	const [sort, setSort] = useState('featured');

	const setCategory = (title: string) => {
		const next = new URLSearchParams(params);
		if (title === 'All') next.delete('category');
		else next.set('category', title);
		setParams(next);
	};

	let list = products.filter(product =>
		productMatchesCategory(product, category, categories)
		&& product.title.toLowerCase().includes(query.toLowerCase())
	);
	if (sort === 'low') list = [...list].sort((a, b) => a.price_in_cents - b.price_in_cents);
	if (sort === 'high') list = [...list].sort((a, b) => b.price_in_cents - a.price_in_cents);
	if (sort === 'name') list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'en'));

	const roots = getRootCategories(categories);
	const currentNode = categories.map(parseCategory).find(node => node.category.title === category);
	const parentTitle = currentNode?.parentTitle ?? (roots.some(root => root.title === category) ? category : null);
	const children = parentTitle ? getChildCategories(categories, parentTitle) : [];

	return <motion.main
		className="section-rail catalogue"
		initial={{ opacity: 0, y: 12 }}
		animate={{ opacity: 1, y: 0 }}
		transition={{ duration: 0.4, ease: EASE_PREMIUM }}
	>
		<p className="eyebrow">YOUR NEXT EVERYDAY FAVOURITE</p>
		<h1>{category === 'All' ? 'The full edit.' : `${category}.`}</h1>
		<p>Care for yourself. Dress for you. Find it all here.</p>
		<div className="catalogue-toolbar">
			<div>
				<div className="filter-chips">
					<button aria-pressed={category === 'All'} onClick={() => setCategory('All')}>All</button>
					{roots.map(root => <button key={root.id} aria-pressed={category === root.title || parentTitle === root.title} onClick={() => setCategory(root.title)}>{root.title}</button>)}
				</div>
				{children.length > 0 && <div className="filter-chips subcategory-chips">{children.map(child => <button key={child.id} aria-pressed={category === child.title} onClick={() => setCategory(child.title)}>{parseCategory(child).childTitle}</button>)}</div>}
			</div>
			<label className="sort-label">Sort by <select value={sort} onChange={e => setSort(e.target.value)}><option value="featured">Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A–Z</option></select></label>
		</div>
		<Form className="catalogue-search"><Search size={18}/><input aria-label="Search collection" name="q" defaultValue={query} key={query} placeholder="Search products…"/>{category !== 'All' && <input type="hidden" name="category" value={category}/> }<button type="submit">Search ↗</button></Form>
		<p className="result-count">{list.length} essentials {query && `matching “${query}”`}</p>
		{error ? <p role="status">The store is temporarily unavailable. Please try again shortly.</p> : list.length ? <ProductGrid products={list} categories={categories}/> : <div className="empty-state"><h2>No finds just yet.</h2><p>Try a different search or explore the whole edit.</p><button className="button" onClick={() => setParams({})}>Show all products</button></div>}
	</motion.main>;
}

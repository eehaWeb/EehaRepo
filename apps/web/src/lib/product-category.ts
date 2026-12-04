import type { Category, ProductListItem } from '@/api/ecommerce-api';

/** Prefer Hostinger ecommerce collection memberships; fall back to legacy keyword detection. */
export function productCategory(p: ProductListItem, categories: Category[] = []): string {
	for (const membership of p.collections) {
		const category = categories.find(c => c.id === membership.collection_id);
		if (category?.title) return category.title;
	}

	const s = (p.title + ' ' + p.subtitle).toLowerCase();
	if (/lip|foundation|mascara|blush|eyeshadow|eyeliner|concealer|powder|makeup|cosmetic|bronzer|highlighter|primer/.test(s)) return 'Cosmetics';
	if (/hair|shampoo|conditioner/.test(s)) return 'Hair care';
	if (/shirt|trouser|dress|cotton|clothing|jeans|tee/.test(s)) return 'Clothing';
	return 'Skincare';
}

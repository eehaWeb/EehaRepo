import type { Category, ProductListItem } from '@/api/ecommerce-api';

export type CategoryNode = {
	category: Category;
	parentTitle: string | null;
	childTitle: string;
};

const metadataText = (category: Category, keys: string[]): string | null => {
	for (const key of keys) {
		const value = category.metadata?.[key];
		if (typeof value === 'string' && value.trim()) return value.trim();
	}
	return null;
};

export function parseCategory(category: Category): CategoryNode {
	const metadataParent = metadataText(category, ['parent', 'parent_title', 'parentTitle', 'parent_id']);
	if (metadataParent) {
		const parent = metadataParent === category.id ? null : metadataParent;
		return { category, parentTitle: parent, childTitle: category.title };
	}

	const match = category.title.match(/^(.+?)\s*(?:\/|>)\s*(.+)$/);
	if (match) {
		return { category, parentTitle: match[1].trim(), childTitle: match[2].trim() };
	}

	return { category, parentTitle: null, childTitle: category.title };
}

const DEFAULT_ROOT_TITLES = ['Skincare', 'Hair care', 'Cosmetics', 'Clothing'];

export function getRootCategories(categories: Category[]): Category[] {
	return DEFAULT_ROOT_TITLES.map(title => {
		const existing = categories.find(category => category.title === title);
		return existing ?? {
			id: `parent:${title}`,
			title,
			image_url: null,
			store_id: '',
			created_at: '',
			updated_at: '',
			deleted_at: null,
			metadata: null,
		};
	});
}

export function getChildCategories(categories: Category[], parentTitle: string): Category[] {
	return categories.filter(category => {
		const node = parseCategory(category);
		return node.parentTitle === parentTitle;
	});
}

export function productMatchesCategory(
	product: ProductListItem,
	categoryTitle: string,
	categories: Category[],
): boolean {
	if (categoryTitle === 'All') return true;

	const selected = categories.find(category => category.title === categoryTitle);
	const children = getChildCategories(categories, categoryTitle);
	const acceptedIds = new Set([
		...(selected ? [selected.id] : []),
		...children.map(category => category.id),
	]);

	if (acceptedIds.size > 0) {
		const hasMembership = product.collections.some(membership => acceptedIds.has(membership.collection_id));
		if (hasMembership) return true;
	}

	const text = `${product.title} ${product.subtitle}`.toLowerCase();
	if (categoryTitle === 'Cosmetics') return /lip|foundation|mascara|blush|eyeshadow|eyeliner|concealer|powder|makeup|cosmetic|bronzer|highlighter|primer/.test(text);
	if (categoryTitle === 'Hair care') return /hair|shampoo|conditioner/.test(text);
	if (categoryTitle === 'Clothing') return /shirt|trouser|dress|cotton|clothing|jeans|tee/.test(text);
	if (categoryTitle === 'Skincare') return !/(lip|foundation|mascara|blush|eyeshadow|eyeliner|concealer|powder|makeup|cosmetic|bronzer|highlighter|primer|hair|shampoo|conditioner|shirt|trouser|dress|cotton|clothing|jeans|tee)/.test(text);

	return false;
}

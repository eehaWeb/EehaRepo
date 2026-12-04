import { Form, Link, NavLink, useNavigation } from 'react-router';
import { ChevronDown, Search, ShoppingBag, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { EEHA_LOGO } from '@/constants/store';
import type { Category } from '@/api/ecommerce-api';
import { getChildCategories, getRootCategories, parseCategory } from '@/lib/category-hierarchy';

export function SiteHeader({ categories = [] }: { categories?: Category[] }) {
	const { lines, isLoading } = useCart();
	const navigation = useNavigation();
	const [openCategory, setOpenCategory] = useState<string | null>(null);
	const roots = getRootCategories(categories);

	return <>
		<div className="announcement">✦ Good skin. Good hair. Great vibes. ✦ <span>Meet your everyday essentials — now even more fun.</span></div>
		<header className="site-header">
			<Link to="/" className="brand-logo" aria-label="Eeha home"><img src={EEHA_LOGO} alt="Eeha" /></Link>
			<nav aria-label="Main navigation" onMouseLeave={() => setOpenCategory(null)}>
				<NavLink to="/shop">Shop all</NavLink>
				{roots.map(root => {
					const children = getChildCategories(categories, root.title);
					return <div
						className="nav-category"
						key={root.id}
						onMouseEnter={() => children.length && setOpenCategory(root.id)}
					>
						{children.length ? <>
							<button
								className="nav-category-trigger"
								aria-expanded={openCategory === root.id}
								onClick={() => setOpenCategory(openCategory === root.id ? null : root.id)}
							>
								{root.title}<ChevronDown size={13} />
							</button>
							<div className="nav-category-menu" data-open={openCategory === root.id}>
								<Link to={`/shop?category=${encodeURIComponent(root.title)}`} onClick={() => setOpenCategory(null)}>All {root.title}</Link>
								{children.map(child => <Link
									key={child.id}
									to={`/shop?category=${encodeURIComponent(child.title)}`}
									onClick={() => setOpenCategory(null)}
								>{parseCategory(child).childTitle}</Link>)}
							</div>
						</> : <Link to={`/shop?category=${encodeURIComponent(root.title)}`}>{root.title}</Link>}
					</div>;
				})}
			</nav>
			<div className="header-actions">
				<Form action="/shop" className="header-search"><Search size={17}/><input name="q" aria-label="Search products" placeholder="Find your essentials"/><button aria-label="Search" type="submit">↗</button></Form>
				<Link to="/account" aria-label="Your account and favourites"><UserRound size={20}/></Link>
				<Link to="/cart" className="bag-link" aria-label="Open shopping bag"><ShoppingBag size={21}/><span>{isLoading ? '–' : lines.length}</span></Link>
			</div>
		</header>
		{navigation.state !== 'idle' && <div className="navigation-progress" role="status">Loading your next find…</div>}
	</>;
}

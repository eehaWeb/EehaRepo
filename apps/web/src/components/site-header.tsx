import { Form, Link, NavLink, useNavigation } from 'react-router';
import { ChevronDown, Search, ShoppingBag, Sparkles, UserRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { EEHA_LOGO } from '@/constants/store';
import type { Category } from '@/api/ecommerce-api';
import { getChildCategories, getRootCategories, parseCategory } from '@/lib/category-hierarchy';
import { EASE_PREMIUM } from '@/components/motion-primitives';

export function SiteHeader({ categories = [] }: { categories?: Category[] }) {
	const { lines, isLoading } = useCart();
	const navigation = useNavigation();
	const [openCategory, setOpenCategory] = useState<string | null>(null);
	const [isScrolled, setIsScrolled] = useState(false);
	const roots = getRootCategories(categories);

	useEffect(() => {
		const onScroll = () => setIsScrolled(window.scrollY > 12);
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => window.removeEventListener('scroll', onScroll);
	}, []);

	return (
		<>
			<div className="announcement">
				<Sparkles size={12} aria-hidden="true" />
				<span>Good skin. Good hair. Great vibes.</span>
				<span className="announcement-sub">Meet your everyday essentials — crafted for your daily ritual.</span>
			</div>
			<header className={isScrolled ? 'site-header site-header-scrolled' : 'site-header'}>
				<Link to="/" className="brand-logo" aria-label="Eeha home">
					<img src={EEHA_LOGO} alt="Eeha" />
				</Link>
				<nav aria-label="Main navigation" onMouseLeave={() => setOpenCategory(null)}>
					<NavLink to="/shop">Shop all</NavLink>
					{roots.map(root => {
						const children = getChildCategories(categories, root.title);
						const isOpen = openCategory === root.id;
						return (
							<div
								className="nav-category"
								key={root.id}
								onMouseEnter={() => children.length && setOpenCategory(root.id)}
							>
								{children.length ? (
									<>
										<button
											className="nav-category-trigger"
											aria-expanded={isOpen}
											onClick={() => setOpenCategory(isOpen ? null : root.id)}
										>
											{root.title}
											<ChevronDown
												size={13}
												style={{
													transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
													transition: 'transform .2s ease',
												}}
											/>
										</button>
										<AnimatePresence>
											{isOpen && (
												<motion.div
													className="nav-category-menu"
													data-open="true"
													initial={{ opacity: 0, y: 8, scale: 0.98 }}
													animate={{ opacity: 1, y: 0, scale: 1 }}
													exit={{ opacity: 0, y: 6, scale: 0.98 }}
													transition={{ duration: 0.18, ease: EASE_PREMIUM }}
												>
													<Link
														to={`/shop?category=${encodeURIComponent(root.title)}`}
														onClick={() => setOpenCategory(null)}
													>
														All {root.title}
													</Link>
													{children.map(child => (
														<Link
															key={child.id}
															to={`/shop?category=${encodeURIComponent(child.title)}`}
															onClick={() => setOpenCategory(null)}
														>
															{parseCategory(child).childTitle}
														</Link>
													))}
												</motion.div>
											)}
										</AnimatePresence>
									</>
								) : (
									<Link to={`/shop?category=${encodeURIComponent(root.title)}`}>{root.title}</Link>
								)}
							</div>
						);
					})}
				</nav>
				<div className="header-actions">
					<Form action="/shop" className="header-search">
						<Search size={16} aria-hidden="true" />
						<input name="q" aria-label="Search products" placeholder="Find your essentials" />
						<button aria-label="Search" type="submit">↗</button>
					</Form>
					<Link to="/account" className="icon-nav-link" aria-label="Your account and favourites">
						<UserRound size={19} />
					</Link>
					<Link to="/cart" className="bag-link icon-nav-link" aria-label="Open shopping bag">
						<ShoppingBag size={19} />
						<motion.span
							key={isLoading ? 'loading' : lines.length}
							initial={{ scale: 0.8, opacity: 0.6 }}
							animate={{ scale: 1, opacity: 1 }}
							transition={{ duration: 0.2 }}
						>
							{isLoading ? '–' : lines.length}
						</motion.span>
					</Link>
				</div>
			</header>
			{navigation.state !== 'idle' && (
				<div className="navigation-progress" role="status">
					Loading your next find…
				</div>
			)}
		</>
	);
}

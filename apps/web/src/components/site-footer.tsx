import { Link } from 'react-router';
import { openCookiePreferences } from '@/lib/cookie-consent';
import { EEHA_LOGO } from '@/constants/store';
import type { Category } from '@/api/ecommerce-api';
import { getRootCategories } from '@/lib/category-hierarchy';

export function SiteFooter({ categories = [] }: { categories?: Category[] }) {
	return (
		<footer className="site-footer">
			<div className="footer-brand-col">
				<Link className="brand-logo footer-brand" to="/" aria-label="Eeha home">
					<img src={EEHA_LOGO} alt="Eeha" />
				</Link>
				<p>
					A little care. A little confidence.
					<br />
					Every day, entirely you.
				</p>
			</div>
			<div>
				<h3>Explore</h3>
				{getRootCategories(categories).map(category => (
					<Link key={category.id} to={`/shop?category=${encodeURIComponent(category.title)}`}>
						{category.title}
					</Link>
				))}
			</div>
			<div>
				<h3>Here to help</h3>
				<Link to="/account">Your account & favourites</Link>
				<Link to="/account?section=orders">My orders</Link>
				<Link to="/account?section=addresses">Saved addresses</Link>
				<Link to="/track">Track your delivery</Link>
				<Link to="/help#delivery">Delivery partner (Shadowfax)</Link>
				<Link to="/help#contact">Contact us</Link>
				<Link to="/help">Shopping & delivery FAQs</Link>
				<Link to="/help#returns">Returns & exchanges</Link>
				<Link to="/help#privacy">Privacy & terms</Link>
				<button onClick={openCookiePreferences}>Cookie settings</button>
			</div>
			<div className="footer-note">
				<span>THE EVERYDAY EDIT</span>
				<p>
					Thoughtful finds for your
					<br />
					skin, hair, and wardrobe.
				</p>
				<Link className="text-link" to="/shop">
					Find your favourites ↗
				</Link>
			</div>
			<div className="footer-bottom">
				© 2026 Eeha <span>Made for your everyday · Delivered with Shadowfax.</span>
			</div>
		</footer>
	);
}

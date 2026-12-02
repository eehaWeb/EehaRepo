import { Form, Link, NavLink, useNavigation } from 'react-router';
import { Search, ShoppingBag, UserRound } from 'lucide-react';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { EEHA_LOGO } from '@/constants/store';
export function SiteHeader() {
 const { lines, isLoading } = useCart();
 const navigation = useNavigation();
 return <><div className="announcement">✦ Good skin. Good hair. Great vibes. ✦ <span>Meet your everyday essentials — now even more fun.</span></div><header className="site-header"><Link to="/" className="brand-logo" aria-label="Eeha home"><img src={EEHA_LOGO} alt="Eeha" /></Link><nav aria-label="Main navigation"><NavLink to="/shop">Shop all</NavLink><Link to="/shop?category=Skincare">Skincare</Link><Link to="/shop?category=Hair%20care">Hair care</Link><Link to="/shop?category=Cosmetics">Cosmetics</Link><Link to="/shop?category=Clothing">Clothing</Link></nav><div className="header-actions"><Form action="/shop" className="header-search"><Search size={17}/><input name="q" aria-label="Search products" placeholder="Find your essentials"/><button aria-label="Search" type="submit">↗</button></Form><Link to="/account" aria-label="Your account and favourites"><UserRound size={20}/></Link><Link to="/cart" className="bag-link" aria-label="Open shopping bag"><ShoppingBag size={21}/><span>{isLoading ? '–' : lines.length}</span></Link></div></header>{navigation.state !== 'idle' && <div className="navigation-progress" role="status">Loading your next find…</div>}</>;
}

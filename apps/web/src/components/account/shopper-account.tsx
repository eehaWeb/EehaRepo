import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useAuth } from '@/hooks/use-auth';
import { usePocketbaseRecords } from '@/hooks/use-pocketbase-records';
import { pocketbaseClient as pb } from '@/lib/pocketbase-client';
import { ShipmentTracker } from '@/components/delivery/shipment-tracker';

type OrderSummary = {
	orderReference: string;
	status: string;
	items: Array<{ title: string; quantity: number }>;
	totalInCents: number;
	currencyCode: string;
	created: string;
	trackingNumber?: string;
	deliveryPartner?: string;
};

export function ShopperAccount() {
	const auth = useAuth();
	const [params, setParams] = useSearchParams();
	const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
	const [busy, setBusy] = useState(false);
	const [message, setMessage] = useState('');
	const [trackingOrder, setTrackingOrder] = useState<string | null>(null);
	const [localOrders, setLocalOrders] = useState<OrderSummary[]>([]);
	const section = params.get('section') === 'orders' ? 'orders' : 'account';
	const fav = usePocketbaseRecords('wishlist', { enabled: auth.isAuthed, sort: '-created' });
	const orders = usePocketbaseRecords('orders', {
		enabled: auth.isAuthed,
		sort: '-created',
		filter: auth.user?.id ? pb.filter('owner = {:owner}', { owner: auth.user.id }) : undefined,
		perPage: 20,
	});

	useEffect(() => {
		try {
			setLocalOrders(JSON.parse(localStorage.getItem('eeha-order-history') || '[]'));
		} catch {
			setLocalOrders([]);
		}
	}, [auth.isAuthed]);

	const setSection = (next: 'account' | 'orders') => {
		if (next === 'orders') setParams({ section: 'orders' });
		else setParams({});
	};

	return <main className="section-rail account-page">
		<p className="eyebrow">YOUR OWN LITTLE CORNER</p>
		<h1>{auth.isAuthed ? `Hello, ${auth.user?.name || 'you'}.` : 'Welcome to the edit.'}</h1>
		{auth.isLoading ? <p role="status">Loading your account…</p> : auth.isAuthed ? <>
			<p>{auth.user?.email}</p>
			<div className="account-tabs" role="tablist" aria-label="Account sections">
				<button role="tab" aria-selected={section === 'account'} onClick={() => setSection('account')}>Favourites</button>
				<button role="tab" aria-selected={section === 'orders'} onClick={() => setSection('orders')}>My orders</button>
				<button className="signout-tab" onClick={() => { auth.logout(); setMessage(''); }}>Sign out</button>
			</div>

			{section === 'orders' ? <section className="account-orders">
				<div className="section-heading"><h2>Previous orders.</h2><Link to="/shop" className="text-link">Keep shopping ↗</Link></div>
				{orders.isLoading ? <p role="status">Loading your orders…</p> : <>
					{(() => {
						const pbOrders: OrderSummary[] = orders.records.map(record => ({
							orderReference: String(record.order_reference),
							status: String(record.shipment_status || record.status || 'Confirmed'),
							items: Array.isArray(record.items) ? record.items as Array<{ title: string; quantity: number }> : [],
							totalInCents: Number(record.total_cents || 0),
							currencyCode: String(record.currency_code || 'INR'),
							created: String(record.created),
							trackingNumber: String(record.tracking_number || record.awb || '').trim() || undefined,
							deliveryPartner: String(record.delivery_partner || 'Shadowfax'),
						}));
						const combined = [...pbOrders, ...localOrders].filter((order, index, all) => all.findIndex(item => item.orderReference === order.orderReference) === index);
						if (!combined.length) return <div className="empty-state account-empty"><h2>No orders yet.</h2><p>When you complete a purchase, it will appear here.</p><Link className="button" to="/shop">Explore the collection</Link></div>;
						return <div className="order-list">{combined.map(order => <article className="order-card" key={order.orderReference}>
							<div className="order-card-head"><div><p className="eyebrow">{order.orderReference}</p><h3>{order.status}</h3></div><time>{new Date(order.created).toLocaleDateString('en-IN', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' })}</time></div>
							<div className="order-items">{order.items.map((item, index) => <p key={`${order.orderReference}-${index}`}><span>{item.quantity} × {item.title}</span></p>)}</div>
							<p className="order-total"><span>Total</span><strong>{order.currencyCode === 'INR' ? '₹' : `${order.currencyCode} `}{(order.totalInCents / 100).toFixed(2)}</strong></p>
							<div className="order-delivery">
								<span>
									Delivery partner: <strong>{order.deliveryPartner || 'Shadowfax'}</strong>
									{order.trackingNumber ? ` · AWB ${order.trackingNumber}` : ' · Tracking updates when dispatched'}
								</span>
								{order.trackingNumber ? (
									<button
										type="button"
										className="text-link order-track-toggle"
										onClick={() => setTrackingOrder(trackingOrder === order.orderReference ? null : order.orderReference)}
									>
										{trackingOrder === order.orderReference ? 'Hide tracking' : 'Track live ↗'}
									</button>
								) : (
									<Link className="text-link" to="/track">Track by AWB ↗</Link>
								)}
							</div>
							{trackingOrder === order.orderReference && order.trackingNumber && (
								<div style={{ marginTop: 14 }}>
									<ShipmentTracker defaultAwb={order.trackingNumber} compact />
								</div>
							)}
						</article>)}</div>;
					})()}
				</>}
			</section> : <section style={{ marginTop: 50 }}>
				<div className="section-heading"><h2>Saved for later.</h2><Link to="/shop" className="text-link">Explore more ↗</Link></div>
				{fav.isLoading ? <p role="status">Loading your favourites…</p> : fav.error ? <p role="alert">Could not load favourites. <button onClick={() => fav.reload()}>Try again</button></p> : !fav.records.length ? <p>No favourites yet. Save a product you love to find it here.</p> : <div className="product-grid">{fav.records.map(r => <article className="product-card" key={r.id}><Link to={`/product/${r.handle}`}><div className="product-image">{r.image && <img src={String(r.image)} alt={String(r.title)} />}</div><h3>{String(r.title)}</h3></Link><button className="remove-button" onClick={async () => { try { await fav.remove(r.id); } catch { setMessage('Could not remove this favourite. Please try again.'); } }}>Remove favourite</button></article>)}</div>}
			</section>}
			{message && <p role="status">{message}</p>}
		</> : <div className="help-content"><div className="filter-chips"><button aria-pressed={mode === 'login'} onClick={() => { setMode('login'); setMessage(''); }}>Sign in</button><button aria-pressed={mode === 'signup'} onClick={() => { setMode('signup'); setMessage(''); }}>Create account</button></div><form className="form-fields" style={{ maxWidth: 440 }} onSubmit={async e => { e.preventDefault(); setBusy(true); setMessage(''); const d = new FormData(e.currentTarget); try { const email = String(d.get('email')); if (mode === 'reset') { await pb.collection('users').requestPasswordReset(email); setMessage('If an account exists for this email, a password reset link is on its way.'); } else if (mode === 'signup') { await auth.signup(email, String(d.get('password')), { name: String(d.get('name')) }); } else await auth.login(email, String(d.get('password'))); } catch { setMessage(mode === 'login' ? 'Could not sign in. Please check your email and password.' : mode === 'signup' ? 'Could not create your account. Use a valid email and a password of at least 8 characters, or sign in if you already have an account.' : 'Could not send the reset link. Please try again.'); } finally { setBusy(false); } }}>{mode === 'reset' && <h2 style={{ fontSize: 26, marginTop: 30 }}>Reset your password</h2>} {mode === 'signup' && <label>Your name<input name="name" autoComplete="name" required maxLength={100}/></label>}<label>Email address<input name="email" type="email" autoComplete="email" required/></label>{mode !== 'reset' && <label>Password<input name="password" type="password" minLength={8} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required/><small>At least 8 characters.</small></label>}{message && <p role="status">{message}</p>}<button className="button" disabled={busy}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account ↗' : mode === 'reset' ? 'Send reset link ↗' : 'Sign in ↗'}</button></form><button className="remove-button" style={{ marginTop: 20 }} onClick={() => { setMode(mode === 'reset' ? 'login' : 'reset'); setMessage(''); }}>{mode === 'reset' ? 'Back to sign in' : 'Forgot your password?'}</button><p className="buy-note">Your favourites and orders are saved to your account. <Link to="/help#privacy">Privacy information</Link></p></div>}
	</main>;
}

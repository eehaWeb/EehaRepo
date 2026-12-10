import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { motion } from 'framer-motion';
import { Check, Copy, MapPin } from 'lucide-react';
import { useCart, cartLineKey } from '@/hooks/use-ecommerce-cart';
import { useEcommerceCheckout } from '@/hooks/use-ecommerce-checkout';
import { useAuth } from '@/hooks/use-auth';
import { EcommerceApiError, formatCurrency, trackEcommerceEvent, EcommerceTrackingEvent } from '@/api/ecommerce-api';
import { PincodeChecker } from '@/components/delivery/pincode-checker';
import { AddressForm } from '@/components/account/saved-addresses';
import { RazorpayCheckoutButton } from '@/components/cart/razorpay-checkout-button';
import { formatAddressLines, useSavedAddresses } from '@/hooks/use-saved-addresses';
import { EASE_PREMIUM } from '@/components/motion-primitives';

export function ShoppingBag() {
	const c = useCart();
	const checkout = useEcommerceCheckout();
	const { user, isAuthed } = useAuth();
	const { addresses, defaultAddress, saveAddress } = useSavedAddresses();
	const [selectedAddressId, setSelectedAddressId] = useState<string>('');
	const [addingAddress, setAddingAddress] = useState(false);
	const [copied, setCopied] = useState(false);
	const [isLocalHost, setIsLocalHost] = useState(false);

	useEffect(() => {
		setIsLocalHost(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
	}, []);

	useEffect(() => {
		if (!c.isLoading) {
			trackEcommerceEvent({
				event: EcommerceTrackingEvent.ViewCart,
				items: c.lines.map(l => ({
					product: { id: l.productId, title: l.title },
					variant: { id: l.variantId, price_in_cents: l.priceInCents, currency_info: l.currencyInfo },
					quantity: l.quantity,
				})),
			});
		}
	}, [c.isLoading, c.lines]);

	useEffect(() => {
		if (defaultAddress && !addresses.some(a => a.id === selectedAddressId)) {
			setSelectedAddressId(defaultAddress.id);
		}
	}, [addresses, defaultAddress, selectedAddressId]);

	const selectedAddress = useMemo(
		() => addresses.find(a => a.id === selectedAddressId) ?? defaultAddress ?? null,
		[addresses, defaultAddress, selectedAddressId],
	);

	const selectedLines = selectedAddress ? formatAddressLines(selectedAddress) : null;
	const isDemoOnlyCart = c.lines.length > 0 && c.lines.every(l => l.variantId.startsWith('demo-'));
	const checkoutErrorText = checkout.error instanceof EcommerceApiError && checkout.error.body?.message
		? checkout.error.body.message
		: checkout.error instanceof Error && checkout.error.message && !checkout.error.message.startsWith('HTTP ')
			? checkout.error.message
			: 'Checkout is temporarily unavailable. Please try again. Your bag is safe.';

	const handleCopyAddress = async () => {
		if (!selectedLines) return;
		try {
			await navigator.clipboard.writeText(selectedLines.fullText);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// Ignore clipboard failures in restricted contexts.
		}
	};

	return (
		<motion.main
			className="section-rail"
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: EASE_PREMIUM }}
		>
			<p className="eyebrow">YOUR EVERYDAY EDIT</p>
			<h1>Your shopping bag.</h1>
			{c.isLoading ? (
				<p role="status">Loading your bag…</p>
			) : !c.lines.length ? (
				<div className="empty-state">
					<h2>A little room for something good.</h2>
					<p>Your bag is empty. Let’s find your next favourite.</p>
					<div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
						<Link className="button" to="/shop">Explore the edit ↗</Link>
						{isLocalHost && (
							<button
								type="button"
								className="button outline"
								onClick={() => {
									c.addLine({
										productId: 'demo-cleanser',
										variantId: 'demo-cleanser-100ml',
										title: 'Dewy Barrier Gel Cleanser',
										variantTitle: '100 ml',
										image: '/eeha-banner.png',
										priceInCents: 89900,
										currencyInfo: { code: 'INR', symbol: '₹', decimal_digits: 2 },
										quantity: 1,
										manageInventory: false,
									});
									c.addLine({
										productId: 'demo-mist',
										variantId: 'demo-mist-150ml',
										title: 'Silk Cloud Leave-In Mist',
										variantTitle: '150 ml',
										image: '/eeha-banner.png',
										priceInCents: 94900,
										currencyInfo: { code: 'INR', symbol: '₹', decimal_digits: 2 },
										quantity: 1,
										manageInventory: false,
									});
								}}
							>
								Load demo bag items
							</button>
						)}
					</div>
				</div>
			) : (
				<div className="cart-layout">
					<div>
						{c.lines.map(l => (
							<article className="cart-line" key={cartLineKey(l)}>
								{l.image && <img src={l.image} alt={l.title} />}
								<div>
									<h3>{l.title}</h3>
									{l.variantId.startsWith('demo-') && (
										<span className="tracking-pill" style={{ display: 'inline-block', marginBottom: 6 }}>
											Demo item
										</span>
									)}
									{l.variantTitle && <p>{l.variantTitle}</p>}
									<p>{formatCurrency(l.priceInCents, l.currencyInfo)}</p>
									<div className="quantity">
										<button
											aria-label={`Decrease ${l.title} quantity`}
											onClick={() => c.setQuantity(cartLineKey(l), l.quantity - 1)}
										>
											−
										</button>
										<span>{l.quantity}</span>
										<button
											aria-label={`Increase ${l.title} quantity`}
											onClick={() => c.setQuantity(cartLineKey(l), l.quantity + 1)}
										>
											+
										</button>
									</div>
									<button className="remove-button" onClick={() => c.removeLine(cartLineKey(l))}>
										Remove
									</button>
								</div>
							</article>
						))}
					</div>
					<aside className="cart-summary">
						<h2 style={{ fontSize: 26 }}>Your order</h2>
						<p className="cart-total">
							<span>Subtotal</span>
							<span>{formatCurrency(c.totalInCents, c.currencyInfo)}</span>
						</p>
						<p>Delivery via Shadowfax and any applicable taxes are calculated at checkout.</p>

						<div className="delivery-box delivery-box-compact">
							<div className="delivery-box-head">
								<MapPin size={16} aria-hidden="true" />
								<span>Saved delivery address</span>
							</div>

							{addingAddress ? (
								<AddressForm
									defaultName={user?.name || ''}
									submitLabel="Save & use address ↗"
									onSubmit={async (input) => {
										const saved = await saveAddress(input);
										setSelectedAddressId(saved.id);
										setAddingAddress(false);
									}}
									onCancel={() => setAddingAddress(false)}
								/>
							) : selectedAddress && selectedLines ? (
								<div className="cart-address-preview">
									{addresses.length > 1 && (
										<label className="cart-address-select">
											<span className="sr-only">Choose saved address</span>
											<select
												value={selectedAddress.id}
												onChange={event => setSelectedAddressId(event.target.value)}
											>
												{addresses.map(addr => (
													<option key={addr.id} value={addr.id}>
														{addr.label} — {addr.addressLine1}, {addr.pincode}
													</option>
												))}
											</select>
										</label>
									)}
									<p className="address-recipient">{selectedLines.recipient}</p>
									<p className="address-lines">{selectedLines.street}</p>
									<p className="address-lines">{selectedLines.cityStatePin}</p>
									<div className="cart-address-actions">
										<button
											type="button"
											className="text-link order-track-toggle"
											onClick={() => setAddingAddress(true)}
										>
											+ New address
										</button>
										<button
											type="button"
											className="text-link order-track-toggle"
											onClick={handleCopyAddress}
										>
											{copied ? (
												<>
													<Check size={13} aria-hidden="true" /> Copied
												</>
											) : (
												<>
													<Copy size={13} aria-hidden="true" /> Copy address
												</>
											)}
										</button>
										{isAuthed && (
											<Link className="text-link" to="/account?section=addresses">
												Manage
											</Link>
										)}
									</div>
								</div>
							) : (
								<div className="cart-address-empty">
									<p className="delivery-result-meta">
										{isAuthed
											? 'Save your delivery address once so it stays ready for future orders.'
											: 'Sign in or save an address below to keep it ready for future orders.'}
									</p>
									<div className="cart-address-actions">
										<button
											type="button"
											className="text-link order-track-toggle"
											onClick={() => setAddingAddress(true)}
										>
											+ Add delivery address
										</button>
										{!isAuthed && (
											<Link className="text-link" to="/account?section=addresses">
												Sign in ↗
											</Link>
										)}
									</div>
								</div>
							)}
						</div>

						<PincodeChecker compact pincodeOverride={selectedAddress?.pincode} />

						<button
							className="button"
							disabled={checkout.isBusy}
							onClick={() =>
								checkout.start({
									locale: 'en',
									customer: user ? { external_id: user.id, email: user.email } : undefined,
									shippingAddress: selectedAddress ?? undefined,
								})
							}
						>
							{checkout.isBusy
								? 'Preparing checkout…'
								: isDemoOnlyCart && isLocalHost
									? 'Complete demo checkout ↗'
									: 'Secure checkout ↗'}
						</button>
						{Boolean(checkout.error) && (
							<p className="error-message" role="alert">
								{checkoutErrorText}
							</p>
						)}
						<div className="checkout-divider"><span>or pay directly via</span></div>
						<RazorpayCheckoutButton
							lines={c.lines}
							totalInCents={c.totalInCents}
							currencyInfo={c.currencyInfo}
							user={user ? { id: user.id, email: user.email, name: user.name } : null}
							selectedAddress={selectedAddress}
							disabled={checkout.isBusy}
						/>
						{checkout.shortages.length > 0 && (
							<div role="alert">
								{checkout.shortages.map(s => (
									<p key={s.line.variantId}>
										{s.line.title}: only {s.available} available.
									</p>
								))}
								<button className="button outline" onClick={checkout.applyAvailableStock}>
									Update bag to available stock
								</button>
							</div>
						)}
						<p className="buy-note">
							Your saved address stays on your Eeha account &amp; order history. Available payment options are shown at checkout.
						</p>
						<Link className="text-link" to="/shop">
							Continue shopping
						</Link>
					</aside>
				</div>
			)}
		</motion.main>
	);
}

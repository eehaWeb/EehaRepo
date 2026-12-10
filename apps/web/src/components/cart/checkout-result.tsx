import { useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCart } from '@/hooks/use-ecommerce-cart';
import { useAuth } from '@/hooks/use-auth';
import { pocketbaseClient as pb } from '@/lib/pocketbase-client';

export function CheckoutResult({ success }: { success: boolean }) {
	const { isLoading, clear } = useCart();
	const { user, isAuthed } = useAuth();
	const [params] = useSearchParams();
	const saved = useRef(false);

	useEffect(() => {
		if (!success || isLoading || saved.current) return;
		saved.current = true;

		const raw = localStorage.getItem('eeha-pending-order');
		if (raw) {
			try {
				const pending = JSON.parse(raw);
				const orderReference = params.get('order') || pending.orderReference;
				const paymentId = params.get('payment_id') || pending.paymentId || undefined;
				const paymentMethod = params.get('gateway') === 'razorpay'
					? 'Razorpay'
					: pending.paymentMethod || 'Hostinger Checkout';
				const orderStatus = paymentMethod === 'Razorpay' ? 'Paid' : 'Confirmed';
				const history = JSON.parse(localStorage.getItem('eeha-order-history') || '[]');
				const order = {
					orderReference,
					status: orderStatus,
					items: pending.items,
					totalInCents: pending.totalInCents,
					currencyCode: pending.currencyCode,
					created: new Date().toISOString(),
					customerExternalId: pending.customerExternalId ?? null,
					shippingAddress: pending.shippingAddress ?? null,
					deliveryPartner: 'Shadowfax',
					paymentMethod,
					...(paymentId ? { paymentId } : {}),
				};
				if (!history.some((entry: { orderReference?: string }) => entry.orderReference === orderReference)) {
					localStorage.setItem('eeha-order-history', JSON.stringify([order, ...history].slice(0, 50)));
				}

				if (isAuthed && user?.id && pending.customerExternalId === user.id) {
					const baseRecord = {
						owner: user.id,
						order_reference: orderReference,
						status: orderStatus,
						total_cents: pending.totalInCents,
						currency_code: pending.currencyCode,
						items: pending.items,
					};
					void pb.collection('orders').create({
						...baseRecord,
						...(pending.shippingAddress ? { shipping_address: pending.shippingAddress } : {}),
						delivery_partner: 'Shadowfax',
						payment_method: paymentMethod,
						...(paymentId ? { payment_id: paymentId } : {}),
					}).catch(() => pb.collection('orders').create(baseRecord).catch(() => {}));
				}
			} catch {
				// Keep the cart clear path working even if order history storage fails.
			}
			localStorage.removeItem('eeha-pending-order');
		}

		clear();
	}, [success, isLoading, clear, params, isAuthed, user?.id]);

	return <main className="section-rail empty-state">
		<p className="eyebrow">EEHA</p>
		<h1>{success ? 'Good things are on their way.' : 'Your bag is waiting.'}</h1>
		<p>{success ? 'Thank you for shopping with us. Your order is confirmed and its details are available in your account.' : 'Checkout was cancelled. Nothing was charged, and your shopping bag is unchanged.'}</p>
		<Link className="button" to={success ? '/account?section=orders' : '/cart'}>{success ? 'View my orders' : 'Back to your bag'} ↗</Link>
	</main>;
}

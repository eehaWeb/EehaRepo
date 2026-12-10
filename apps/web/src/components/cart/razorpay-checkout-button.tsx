import { useState } from 'react';
import { createPortal } from 'react-dom';
import { CreditCard, ShieldCheck, Smartphone, Landmark, X } from 'lucide-react';
import type { CartLine } from '@/hooks/use-ecommerce-cart';
import { formatCurrency, type CurrencyInfo } from '@/api/ecommerce-api';
import type { SavedAddress } from '@/hooks/use-saved-addresses';
import { EASE_PREMIUM } from '@/components/motion-primitives';
import { AnimatePresence, motion } from 'framer-motion';

type RazorpaySuccessResponse = {
	razorpay_payment_id: string;
	razorpay_order_id: string;
	razorpay_signature: string;
};

type RazorpayInstance = {
	open: () => void;
	on: (event: string, cb: (response: { error?: { description?: string } }) => void) => void;
};

declare global {
	interface Window {
		Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
	}
}

type OrderCreateResponse =
	| { configured: false; demo: false; message: string }
	| {
		configured: true;
		demo: boolean;
		keyId: string;
		orderId: string;
		amount: number;
		currency: string;
		orderReference: string;
	};

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

const loadRazorpayScript = (): Promise<boolean> => {
	if (typeof window === 'undefined') return Promise.resolve(false);
	if (window.Razorpay) return Promise.resolve(true);

	return new Promise((resolve) => {
		const existing = document.querySelector(`script[src="${RAZORPAY_SCRIPT_SRC}"]`);
		if (existing) {
			existing.addEventListener('load', () => resolve(true), { once: true });
			existing.addEventListener('error', () => resolve(false), { once: true });
			return;
		}
		const script = document.createElement('script');
		script.src = RAZORPAY_SCRIPT_SRC;
		script.async = true;
		script.onload = () => resolve(true);
		script.onerror = () => resolve(false);
		document.body.appendChild(script);
	});
};

export function RazorpayCheckoutButton({
	lines,
	totalInCents,
	currencyInfo,
	user,
	selectedAddress,
	disabled,
}: {
	lines: CartLine[];
	totalInCents: number;
	currencyInfo: CurrencyInfo | null;
	user: { id: string; email?: string; name?: string } | null;
	selectedAddress: SavedAddress | null;
	disabled?: boolean;
}) {
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [demoOrder, setDemoOrder] = useState<Extract<OrderCreateResponse, { configured: true }> | null>(null);
	const [demoMethod, setDemoMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');

	const savePendingOrder = (orderReference: string) => {
		const pendingOrder = {
			orderReference,
			items: lines.map(line => ({
				title: line.title,
				variantTitle: line.variantTitle ?? null,
				quantity: line.quantity,
				priceInCents: line.priceInCents,
				image: line.image,
			})),
			totalInCents: lines.reduce((total, line) => total + line.priceInCents * line.quantity, 0),
			currencyCode: lines[0]?.currencyInfo?.code ?? 'INR',
			customerExternalId: user?.id ?? null,
			shippingAddress: selectedAddress ?? null,
			paymentMethod: 'Razorpay',
		};
		localStorage.setItem('eeha-pending-order', JSON.stringify(pendingOrder));
	};

	const verifyAndComplete = async ({
		orderReference,
		razorpayOrderId,
		razorpayPaymentId,
		razorpaySignature,
	}: {
		orderReference: string;
		razorpayOrderId: string;
		razorpayPaymentId: string;
		razorpaySignature: string;
	}) => {
		const response = await fetch('/api/razorpay/verify', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({
				orderReference,
				razorpayOrderId,
				razorpayPaymentId,
				razorpaySignature,
			}),
		});
		const data = (await response.json().catch(() => null)) as { verified?: boolean; error?: string } | null;
		if (!response.ok || !data?.verified) {
			throw new Error(data?.error || 'Payment verification failed.');
		}
		window.location.href = `/checkout/success?order=${encodeURIComponent(orderReference)}&gateway=razorpay&payment_id=${encodeURIComponent(razorpayPaymentId)}`;
	};

	const startRazorpay = async () => {
		if (!lines.length) return;
		setBusy(true);
		setError('');

		const orderReference = `EEHA-${Date.now().toString().slice(-10)}`;

		try {
			const response = await fetch('/api/razorpay/order', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					orderReference,
					items: lines.map(line => ({
						variantId: line.variantId,
						quantity: line.quantity,
					})),
				}),
			});
			const data = (await response.json().catch(() => null)) as (OrderCreateResponse & { error?: string }) | null;

			if (!response.ok || !data) {
				setError(data?.error || 'Could not start Razorpay checkout. Please try again.');
				setBusy(false);
				return;
			}

			if (!data.configured) {
				setError(data.message);
				setBusy(false);
				return;
			}

			savePendingOrder(data.orderReference);

			if (data.demo) {
				setDemoOrder(data);
				setBusy(false);
				return;
			}

			const loaded = await loadRazorpayScript();
			if (!loaded || !window.Razorpay) {
				setError('Could not load Razorpay checkout. Please check your connection or use Secure checkout.');
				setBusy(false);
				return;
			}

			const razorpay = new window.Razorpay({
				key: data.keyId,
				amount: data.amount,
				currency: data.currency,
				name: 'Eeha',
				description: `Order ${data.orderReference}`,
				order_id: data.orderId,
				prefill: {
					name: selectedAddress?.fullName || user?.name || '',
					email: user?.email || '',
					contact: selectedAddress?.phone || '',
				},
				notes: {
					order_reference: data.orderReference,
					...(selectedAddress?.pincode ? { pincode: selectedAddress.pincode } : {}),
				},
				theme: {
					color: '#1e4257',
				},
				modal: {
					ondismiss: () => setBusy(false),
				},
				handler: async (paymentResult: RazorpaySuccessResponse) => {
					try {
						await verifyAndComplete({
							orderReference: data.orderReference,
							razorpayOrderId: paymentResult.razorpay_order_id,
							razorpayPaymentId: paymentResult.razorpay_payment_id,
							razorpaySignature: paymentResult.razorpay_signature,
						});
					} catch (verifyError) {
						setError(verifyError instanceof Error ? verifyError.message : 'Payment verification failed.');
						setBusy(false);
					}
				},
			});

			razorpay.on('payment.failed', (failure) => {
				setError(failure.error?.description || 'Payment was not completed. Your bag is safe.');
				setBusy(false);
			});

			razorpay.open();
		} catch (checkoutError) {
			setError(checkoutError instanceof Error ? checkoutError.message : 'Razorpay checkout failed.');
			setBusy(false);
		}
	};

	const completeDemoPayment = async () => {
		if (!demoOrder) return;
		setBusy(true);
		setError('');
		try {
			await verifyAndComplete({
				orderReference: demoOrder.orderReference,
				razorpayOrderId: demoOrder.orderId,
				razorpayPaymentId: `pay_demo_${Date.now().toString(36)}`,
				razorpaySignature: 'demo_signature',
			});
		} catch (verifyError) {
			setError(verifyError instanceof Error ? verifyError.message : 'Demo payment failed.');
			setBusy(false);
		}
	};

	return (
		<>
			<button
				type="button"
				className="button outline razorpay-button"
				disabled={disabled || busy}
				onClick={startRazorpay}
			>
				<CreditCard size={16} aria-hidden="true" />
				{busy ? 'Opening Razorpay…' : 'Pay with Razorpay (UPI / Card) ↗'}
			</button>

			{error && (
				<p className="error-message" role="alert" style={{ marginTop: 10 }}>
					{error}
				</p>
			)}

			{typeof document !== 'undefined' && createPortal(
				<AnimatePresence>
					{demoOrder && (
						<motion.div
							className="razorpay-demo-backdrop"
							role="dialog"
							aria-modal="true"
							aria-labelledby="razorpay-demo-title"
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
						>
							<motion.div
								className="razorpay-demo-modal"
								initial={{ opacity: 0, y: 18, scale: 0.97 }}
								animate={{ opacity: 1, y: 0, scale: 1 }}
								exit={{ opacity: 0, y: 12, scale: 0.97 }}
								transition={{ duration: 0.22, ease: EASE_PREMIUM }}
							>
								<div className="razorpay-demo-head">
									<div>
										<p className="eyebrow">RAZORPAY TEST CHECKOUT (DEMO)</p>
										<h3 id="razorpay-demo-title">Eeha · {formatCurrency(totalInCents, currencyInfo)}</h3>
									</div>
									<button
										type="button"
										className="razorpay-close"
										aria-label="Close Razorpay modal"
										onClick={() => setDemoOrder(null)}
									>
										<X size={18} />
									</button>
								</div>

								<p className="delivery-result-meta" style={{ marginBottom: 14 }}>
									Order <strong>{demoOrder.orderReference}</strong> · Add{' '}
									<code>RAZORPAY_KEY_ID</code> &amp; <code>RAZORPAY_KEY_SECRET</code> in Hostinger to accept live
									UPI, Card &amp; Netbanking payments.
								</p>

								<div className="razorpay-method-grid" role="radiogroup" aria-label="Demo payment method">
									<button
										type="button"
										className="razorpay-method-chip"
										aria-checked={demoMethod === 'upi'}
										role="radio"
										onClick={() => setDemoMethod('upi')}
									>
										<Smartphone size={16} aria-hidden="true" />
										<span>UPI / QR</span>
									</button>
									<button
										type="button"
										className="razorpay-method-chip"
										aria-checked={demoMethod === 'card'}
										role="radio"
										onClick={() => setDemoMethod('card')}
									>
										<CreditCard size={16} aria-hidden="true" />
										<span>Card</span>
									</button>
									<button
										type="button"
										className="razorpay-method-chip"
										aria-checked={demoMethod === 'netbanking'}
										role="radio"
										onClick={() => setDemoMethod('netbanking')}
									>
										<Landmark size={16} aria-hidden="true" />
										<span>Netbanking</span>
									</button>
								</div>

								<p className="razorpay-secure-note">
									<ShieldCheck size={15} aria-hidden="true" />
									<span>Simulated Razorpay payment ({demoMethod.toUpperCase()}) for local testing</span>
								</p>

								<div className="address-form-actions">
									<button
										type="button"
										className="button"
										disabled={busy}
										onClick={completeDemoPayment}
									>
										{busy ? 'Verifying payment…' : `Pay ${formatCurrency(totalInCents, currencyInfo)} ↗`}
									</button>
									<button
										type="button"
										className="button outline"
										disabled={busy}
										onClick={() => setDemoOrder(null)}
									>
										Cancel
									</button>
								</div>
							</motion.div>
						</motion.div>
					)}
				</AnimatePresence>,
				document.body,
			)}
		</>
	);
}

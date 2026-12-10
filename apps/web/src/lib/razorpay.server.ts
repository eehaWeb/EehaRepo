/**
 * Server-side Razorpay Checkout client.
 *
 * Uses `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`
 * from server environment variables (`RAZORPAY_KEY_SECRET` is never exposed to
 * the browser).
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getProducts } from '@/api/ecommerce-api';
import logger from '@/lib/logger.server';
import pocketbaseAdmin from '@/lib/pocketbase-client.server';

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';
const REQUEST_TIMEOUT_MS = 15_000;

const DEMO_VARIANT_PRICES_IN_PAISE: Record<string, { priceInCents: number; currency: string }> = {
	'demo-cleanser-100ml': { priceInCents: 89900, currency: 'INR' },
	'demo-mist-150ml': { priceInCents: 94900, currency: 'INR' },
};

export type RazorpayOrderItemInput = {
	variantId: string;
	quantity: number;
};

export type CreateRazorpayOrderResult =
	| {
		configured: false;
		demo: false;
		message: string;
	}
	| {
		configured: true;
		demo: boolean;
		keyId: string;
		orderId: string;
		amount: number;
		currency: string;
		orderReference: string;
	};

const getKeyId = () => process.env.RAZORPAY_KEY_ID?.trim() || '';
const getKeySecret = () => process.env.RAZORPAY_KEY_SECRET?.trim() || '';
const getWebhookSecret = () => process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || '';

const isDemoModeAllowed = () =>
	process.env.NODE_ENV === 'development' || process.env.RAZORPAY_DEMO_MODE === 'true';

const safeCompareHex = (expectedHex: string, providedHex: string): boolean => {
	const a = Buffer.from(expectedHex.trim().toLowerCase(), 'utf8');
	const b = Buffer.from(providedHex.trim().toLowerCase(), 'utf8');
	return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
};

/** Computes the authoritative order amount in smallest currency units from store variants. */
async function computeAuthoritativeAmount(items: RazorpayOrderItemInput[]): Promise<{
	amount: number;
	currency: string;
	isDemoCart: boolean;
}> {
	const isDemoCart = items.every(item => item.variantId.startsWith('demo-'));
	const hasDemoItem = items.some(item => item.variantId.startsWith('demo-'));

	if (hasDemoItem && !isDemoCart) {
		throw new Error('Demo items cannot be combined with live store products.');
	}

	if (isDemoCart) {
		if (!isDemoModeAllowed()) {
			throw new Error('Demo items are only available in local development.');
		}
		let amount = 0;
		for (const item of items) {
			const demoVariant = DEMO_VARIANT_PRICES_IN_PAISE[item.variantId];
			if (!demoVariant) {
				throw new Error(`Unknown demo item: ${item.variantId}`);
			}
			amount += demoVariant.priceInCents * item.quantity;
		}
		return { amount, currency: 'INR', isDemoCart: true };
	}

	const variantIds = [...new Set(items.map(item => item.variantId))];
	const { products } = await getProducts({ ids: variantIds, limit: variantIds.length });
	const variantMap = new Map<string, { priceInCents: number; currency: string; stock: number | null; manageInventory: boolean }>();

	for (const product of products) {
		for (const variant of product.variants) {
			const unitPrice = variant.sale_price_in_cents ?? variant.price_in_cents;
			variantMap.set(variant.id, {
				priceInCents: unitPrice,
				currency: (variant.currency_info?.code || product.currency || 'INR').toUpperCase(),
				stock: variant.inventory_quantity,
				manageInventory: variant.manage_inventory,
			});
		}
	}

	let totalAmount = 0;
	let currency = 'INR';

	for (const item of items) {
		const variant = variantMap.get(item.variantId);
		if (!variant) {
			throw new Error('One or more items in your bag are no longer available.');
		}
		if (variant.manageInventory && variant.stock !== null && item.quantity > variant.stock) {
			throw new Error('Requested quantity exceeds available stock.');
		}
		currency = variant.currency;
		totalAmount += variant.priceInCents * item.quantity;
	}

	if (totalAmount <= 0) {
		throw new Error('Order total must be greater than zero.');
	}

	return { amount: totalAmount, currency, isDemoCart: false };
}

/** Creates a Razorpay order on Razorpay's API (or a local demo order in dev when keys are unset). */
export async function createRazorpayOrder({
	items,
	orderReference,
}: {
	items: RazorpayOrderItemInput[];
	orderReference: string;
}): Promise<CreateRazorpayOrderResult> {
	const keyId = getKeyId();
	const keySecret = getKeySecret();

	if (!keyId || !keySecret) {
		if (isDemoModeAllowed()) {
			const { amount, currency } = await computeAuthoritativeAmount(items);
			return {
				configured: true,
				demo: true,
				keyId: 'rzp_test_demo',
				orderId: `order_demo_${Date.now().toString(36)}`,
				amount,
				currency,
				orderReference,
			};
		}

		return {
			configured: false,
			demo: false,
			message: 'Razorpay is not configured yet. Please use Secure checkout above.',
		};
	}

	const { amount, currency, isDemoCart } = await computeAuthoritativeAmount(items);
	if (isDemoCart) {
		return {
			configured: true,
			demo: true,
			keyId: 'rzp_test_demo',
			orderId: `order_demo_${Date.now().toString(36)}`,
			amount,
			currency,
			orderReference,
		};
	}

	const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
	const response = await fetch(`${RAZORPAY_API_BASE}/orders`, {
		method: 'POST',
		headers: {
			Authorization: `Basic ${authHeader}`,
			'Content-Type': 'application/json',
			Accept: 'application/json',
		},
		body: JSON.stringify({
			amount,
			currency,
			receipt: orderReference.slice(0, 40),
			notes: { order_reference: orderReference },
		}),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});

	const data = (await response.json().catch(() => null)) as {
		id?: string;
		amount?: number;
		currency?: string;
		error?: { description?: string };
	} | null;

	if (!response.ok || !data?.id) {
		logger.error('Razorpay order creation failed', { status: response.status, data });
		throw new Error(data?.error?.description || 'Could not initialize Razorpay checkout');
	}

	return {
		configured: true,
		demo: false,
		keyId,
		orderId: data.id,
		amount: Number(data.amount ?? amount),
		currency: String(data.currency ?? currency),
		orderReference,
	};
}

/** Verifies Razorpay Checkout's HMAC-SHA256 payment signature. */
export function verifyRazorpayPaymentSignature({
	razorpayOrderId,
	razorpayPaymentId,
	razorpaySignature,
}: {
	razorpayOrderId: string;
	razorpayPaymentId: string;
	razorpaySignature: string;
}): { verified: boolean; demo: boolean } {
	if (isDemoModeAllowed() && razorpayOrderId.startsWith('order_demo_')) {
		return { verified: true, demo: true };
	}

	const keySecret = getKeySecret();
	if (!keySecret) {
		return { verified: false, demo: false };
	}

	const expectedSignature = createHmac('sha256', keySecret)
		.update(`${razorpayOrderId}|${razorpayPaymentId}`)
		.digest('hex');

	return {
		verified: safeCompareHex(expectedSignature, razorpaySignature),
		demo: false,
	};
}

/** Verifies an incoming Razorpay webhook's `X-Razorpay-Signature` header. */
export function verifyRazorpayWebhookSignature(
	rawBody: string,
	signatureHeader: string,
): 'ok' | 'unconfigured' | 'unauthorized' {
	const secret = getWebhookSecret();
	if (!secret) return 'unconfigured';
	if (!signatureHeader) return 'unauthorized';

	const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
	return safeCompareHex(expected, signatureHeader) ? 'ok' : 'unauthorized';
}

/** Updates a PocketBase `orders` record with Razorpay payment status when available. */
export async function syncRazorpayPaymentInPocketBase({
	orderReference,
	paymentId,
	status,
}: {
	orderReference: string;
	paymentId?: string;
	status: string;
}): Promise<boolean> {
	if (!process.env.PB_SUPERUSER_EMAIL || !process.env.PB_SUPERUSER_PASSWORD || !orderReference) {
		return false;
	}

	try {
		const list = await pocketbaseAdmin.listRecords<{ id: string }>('orders', {
			page: 1,
			perPage: 1,
			filter: pocketbaseAdmin.filter('order_reference = {:orderReference}', { orderReference }),
		});
		const record = list.items[0];
		if (!record) return false;

		await pocketbaseAdmin.updateRecord('orders', record.id, {
			status,
			payment_method: 'Razorpay',
			...(paymentId ? { payment_id: paymentId } : {}),
		});
		return true;
	} catch (error) {
		logger.warn('Could not sync Razorpay status into PocketBase orders collection', error);
		return false;
	}
}

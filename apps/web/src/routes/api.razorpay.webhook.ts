import { apiError, json, withApi } from '@/lib/api.server';
import { syncRazorpayPaymentInPocketBase, verifyRazorpayWebhookSignature } from '@/lib/razorpay.server';

const MAX_WEBHOOK_BYTES = 512 * 1024;

type RazorpayWebhookBody = {
	event?: string;
	payload?: {
		payment?: {
			entity?: {
				id?: string;
				notes?: { order_reference?: string };
			};
		};
		order?: {
			entity?: {
				receipt?: string;
				notes?: { order_reference?: string };
			};
		};
	};
};

export const action = withApi(async ({ request }) => {
	if (request.method !== 'POST') {
		return apiError(405, 'Method not allowed');
	}

	const declaredLength = Number(request.headers.get('content-length'));
	if (Number.isFinite(declaredLength) && declaredLength > MAX_WEBHOOK_BYTES) {
		return apiError(413, 'Request body too large');
	}

	const rawBody = await request.text();
	if (Buffer.byteLength(rawBody, 'utf8') > MAX_WEBHOOK_BYTES) {
		return apiError(413, 'Request body too large');
	}

	const signature = request.headers.get('x-razorpay-signature')?.trim() || '';
	const verdict = verifyRazorpayWebhookSignature(rawBody, signature);
	if (verdict === 'unconfigured') return apiError(503, 'Razorpay webhook secret is not configured');
	if (verdict === 'unauthorized') return apiError(401, 'Invalid Razorpay webhook signature');

	let parsed: RazorpayWebhookBody;
	try {
		parsed = JSON.parse(rawBody) as RazorpayWebhookBody;
	} catch {
		return apiError(400, 'Invalid JSON webhook body');
	}

	const paymentEntity = parsed.payload?.payment?.entity;
	const orderEntity = parsed.payload?.order?.entity;
	const orderReference = String(
		paymentEntity?.notes?.order_reference
		|| orderEntity?.notes?.order_reference
		|| orderEntity?.receipt
		|| '',
	).trim();
	const paymentId = paymentEntity?.id ? String(paymentEntity.id).trim() : undefined;

	const status = parsed.event === 'payment.failed'
		? 'Payment failed'
		: parsed.event === 'payment.captured' || parsed.event === 'order.paid'
			? 'Paid'
			: '';

	const synced = orderReference && status
		? await syncRazorpayPaymentInPocketBase({ orderReference, paymentId, status })
		: false;

	return json({ ok: true, synced });
});

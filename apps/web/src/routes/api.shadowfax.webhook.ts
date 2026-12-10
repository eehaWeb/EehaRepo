import { apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { type ShadowfaxWebhookPayload, syncOrderShipmentInPocketBase, verifySharedSecret } from '@/lib/shadowfax.server';

export const action = withApi(async ({ request }) => {
	if (request.method !== 'POST') {
		return apiError(405, 'Method not allowed');
	}

	const authCheck = verifySharedSecret(request, process.env.SHADOWFAX_WEBHOOK_SECRET, 'x-webhook-secret');
	if (authCheck === 'unconfigured') return apiError(503, 'Webhook secret is not configured');
	if (authCheck === 'unauthorized') return apiError(401, 'Unauthorized');

	const payload = await readJsonBody<ShadowfaxWebhookPayload>(request);
	const awbNumber = String(payload.awb_number ?? payload.awb ?? '').trim() || undefined;
	const orderReference = String(payload.client_order_id ?? payload.order_id ?? '').trim() || undefined;
	const shipmentStatus = String(payload.status_display ?? payload.status ?? payload.status_id ?? '').trim() || undefined;

	if (!awbNumber && !orderReference) {
		return apiError(400, 'Missing awb_number or client_order_id');
	}

	const synced = await syncOrderShipmentInPocketBase({
		orderReference,
		awbNumber,
		shipmentStatus,
	});

	return json({ ok: true, synced });
});

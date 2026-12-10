import { z } from 'zod';
import { apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { syncRazorpayPaymentInPocketBase, verifyRazorpayPaymentSignature } from '@/lib/razorpay.server';

const verifySchema = z.object({
	orderReference: z.string().trim().min(4).max(64),
	razorpayOrderId: z.string().trim().min(4).max(120),
	razorpayPaymentId: z.string().trim().min(4).max(120),
	razorpaySignature: z.string().trim().min(1).max(256),
});

export const action = withApi(async ({ request }) => {
	if (request.method !== 'POST') {
		return apiError(405, 'Method not allowed');
	}

	const rawBody = await readJsonBody<unknown>(request);
	const parsed = verifySchema.safeParse(rawBody);
	if (!parsed.success) {
		return apiError(400, parsed.error.issues[0]?.message || 'Invalid Razorpay verification payload');
	}

	const result = verifyRazorpayPaymentSignature(parsed.data);
	if (!result.verified) {
		return apiError(400, 'Razorpay payment signature verification failed');
	}

	if (!result.demo) {
		await syncRazorpayPaymentInPocketBase({
			orderReference: parsed.data.orderReference,
			paymentId: parsed.data.razorpayPaymentId,
			status: 'Paid',
		});
	}

	return json({
		verified: true,
		demo: result.demo,
		orderReference: parsed.data.orderReference,
		paymentId: parsed.data.razorpayPaymentId,
	});
});

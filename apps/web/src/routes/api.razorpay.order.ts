import { z } from 'zod';
import { apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { createRazorpayOrder } from '@/lib/razorpay.server';

const createOrderSchema = z.object({
	orderReference: z.string().trim().min(4).max(64).optional(),
	items: z.array(z.object({
		variantId: z.string().trim().min(1).max(120),
		quantity: z.number().int().positive().max(100),
	})).min(1),
});

export const action = withApi(async ({ request }) => {
	if (request.method !== 'POST') {
		return apiError(405, 'Method not allowed');
	}

	const rawBody = await readJsonBody<unknown>(request);
	const parsed = createOrderSchema.safeParse(rawBody);
	if (!parsed.success) {
		return apiError(400, parsed.error.issues[0]?.message || 'Invalid Razorpay order payload');
	}

	const orderReference = parsed.data.orderReference || `EEHA-${Date.now().toString().slice(-10)}`;

	try {
		const result = await createRazorpayOrder({
			items: parsed.data.items,
			orderReference,
		});
		return json(result);
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Could not create Razorpay order';
		return apiError(400, message);
	}
});

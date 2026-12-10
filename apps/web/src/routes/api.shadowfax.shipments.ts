import { z } from 'zod';
import { apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { createShadowfaxShipment, verifySharedSecret } from '@/lib/shadowfax.server';

const createShipmentSchema = z.object({
	orderReference: z.string().trim().min(3).max(64),
	productValueInRupees: z.number().positive(),
	paymentMode: z.enum(['prepaid', 'cod']).optional(),
	codAmountInRupees: z.number().nonnegative().optional(),
	orderService: z.string().trim().min(1).max(32).optional(),
	weightGrams: z.number().positive().optional(),
	customer: z.object({
		name: z.string().trim().min(1).max(120),
		contact: z.string().trim().min(8).max(20),
		alternateContact: z.string().trim().min(8).max(20).optional(),
		addressLine1: z.string().trim().min(3).max(255),
		addressLine2: z.string().trim().max(255).optional(),
		city: z.string().trim().min(1).max(80),
		state: z.string().trim().min(1).max(80),
		pincode: z.string().trim().regex(/^\d{6}$/, 'Customer PIN code must be 6 digits'),
	}),
	items: z.array(z.object({
		skuId: z.string().trim().min(1).max(100),
		name: z.string().trim().min(1).max(255),
		priceInRupees: z.number().nonnegative(),
		quantity: z.number().int().positive(),
		category: z.string().trim().max(100).optional(),
	})).min(1),
});

export const action = withApi(async ({ request }) => {
	if (request.method !== 'POST') {
		return apiError(405, 'Method not allowed');
	}

	const authCheck = verifySharedSecret(request, process.env.SHADOWFAX_SYNC_SECRET, 'x-sync-secret');
	if (authCheck === 'unconfigured') return apiError(503, 'Shipment sync secret is not configured');
	if (authCheck === 'unauthorized') return apiError(401, 'Unauthorized');

	const rawBody = await readJsonBody<unknown>(request);
	const parsed = createShipmentSchema.safeParse(rawBody);
	if (!parsed.success) {
		return apiError(400, parsed.error.issues[0]?.message || 'Invalid shipment payload');
	}

	try {
		const result = await createShadowfaxShipment(parsed.data);
		return json({
			ok: true,
			partner: 'Shadowfax',
			awbNumber: result.awbNumber,
			orderReference: result.orderReference,
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : 'Could not create Shadowfax shipment';
		return apiError(502, message);
	}
});

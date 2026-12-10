import { apiError, json, withApi } from '@/lib/api.server';
import { checkShadowfaxServiceability, isValidPincode } from '@/lib/shadowfax.server';

export const loader = withApi(async ({ params }) => {
	const pincode = String(params.pincode ?? '').trim();

	if (!isValidPincode(pincode)) {
		return apiError(400, 'Enter a valid 6-digit PIN code');
	}

	try {
		const result = await checkShadowfaxServiceability(pincode);
		return json(
			result,
			result.configured ? { headers: { 'Cache-Control': 'public, max-age=300' } } : undefined,
		);
	} catch {
		return apiError(502, 'Shadowfax serviceability is temporarily unavailable');
	}
});

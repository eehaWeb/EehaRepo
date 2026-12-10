import { type ApiArgs, apiError, json, readJsonBody, withApi } from '@/lib/api.server';
import { isValidAwb, trackShadowfaxShipment } from '@/lib/shadowfax.server';

const handleTrack = async ({ request, params }: ApiArgs) => {
	let rawAwb = String(params.awb ?? '').trim();

	if (!rawAwb && request.method === 'POST') {
		const body = await readJsonBody<{ awb?: string }>(request);
		rawAwb = String(body?.awb ?? '').trim();
	}

	if (!rawAwb) {
		return apiError(400, 'Tracking number (AWB) is required');
	}

	if (!isValidAwb(rawAwb)) {
		return apiError(400, 'Enter a valid Shadowfax AWB number');
	}

	try {
		const result = await trackShadowfaxShipment(rawAwb);
		return json(result);
	} catch {
		return apiError(502, 'Shadowfax tracking is temporarily unavailable');
	}
};

export const loader = withApi(handleTrack);
export const action = withApi(handleTrack);

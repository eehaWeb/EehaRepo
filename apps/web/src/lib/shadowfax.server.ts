/**
 * Server-side Shadowfax logistics client.
 *
 * Uses `SHADOWFAX_TOKEN` and `SHADOWFAX_API_BASE` from server environment
 * variables (never exposed to the client bundle).
 */
import { timingSafeEqual } from 'node:crypto';
import logger from '@/lib/logger.server';
import pocketbaseAdmin from '@/lib/pocketbase-client.server';

const DEFAULT_SHADOWFAX_BASE = 'https://dale.staging.shadowfax.in/api';
const REQUEST_TIMEOUT_MS = 15_000;
const PINCODE_RE = /^\d{6}$/;
const AWB_RE = /^[A-Za-z0-9_-]{4,64}$/;

export type ShadowfaxServiceabilityResponse = {
	configured: boolean;
	partner: 'Shadowfax';
	pincode: string;
	serviceable: boolean | null;
	services: string[];
	estimatedDays: string | null;
	message: string;
};

type ShadowfaxTrackingEvent = {
	statusId: string;
	status: string;
	location: string;
	remarks: string;
	created: string;
};

export type ShadowfaxTrackingResponse = {
	configured: boolean;
	partner: 'Shadowfax';
	awb: string;
	orderReference?: string;
	status: string;
	statusDisplay: string;
	destinationPincode?: number | string;
	lastUpdatedAt?: string;
	events: ShadowfaxTrackingEvent[];
	message?: string;
};

export type CreateShadowfaxShipmentInput = {
	orderReference: string;
	productValueInRupees: number;
	paymentMode?: 'prepaid' | 'cod';
	codAmountInRupees?: number;
	orderService?: string;
	weightGrams?: number;
	customer: {
		name: string;
		contact: string;
		alternateContact?: string;
		addressLine1: string;
		addressLine2?: string;
		city: string;
		state: string;
		pincode: string;
	};
	items: Array<{
		skuId: string;
		name: string;
		priceInRupees: number;
		quantity: number;
		category?: string;
	}>;
};

export type CreateShadowfaxShipmentResult = {
	awbNumber: string;
	orderReference: string;
	raw: unknown;
};

export type ShadowfaxWebhookPayload = {
	awb_number?: string;
	awb?: string;
	client_order_id?: string;
	order_id?: string;
	status?: string;
	status_display?: string;
	status_id?: string;
	location?: string;
	remarks?: string;
	created?: string;
	timestamp?: string;
};

const getToken = () => process.env.SHADOWFAX_TOKEN?.trim() || '';

const getApiBase = () => (process.env.SHADOWFAX_API_BASE?.trim() || DEFAULT_SHADOWFAX_BASE).replace(/\/+$/, '');

export const isValidPincode = (pincode: string) => PINCODE_RE.test(pincode.trim());

export const isValidAwb = (awb: string) => AWB_RE.test(awb.trim());

/** Verifies an incoming bearer or custom secret header against an expected env secret. */
export function verifySharedSecret(request: Request, expectedSecret: string | undefined, headerName: string): 'ok' | 'unconfigured' | 'unauthorized' {
	const expected = expectedSecret?.trim();
	if (!expected) return 'unconfigured';

	const authHeader = request.headers.get('authorization') ?? '';
	const bearerToken = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
	const customHeader = request.headers.get(headerName)?.trim() ?? '';
	const provided = customHeader || bearerToken;

	if (!provided) return 'unauthorized';

	const expectedBuffer = Buffer.from(expected, 'utf8');
	const providedBuffer = Buffer.from(provided, 'utf8');
	if (expectedBuffer.length !== providedBuffer.length) return 'unauthorized';

	return timingSafeEqual(expectedBuffer, providedBuffer) ? 'ok' : 'unauthorized';
}

const shadowfaxHeaders = (token: string, includeJson = false): Record<string, string> => ({
	Authorization: `Token ${token}`,
	Accept: 'application/json',
	...(includeJson ? { 'Content-Type': 'application/json' } : {}),
});

const isDemoEnabled = () =>
	process.env.NODE_ENV === 'development' || process.env.SHADOWFAX_DEMO_MODE === 'true';

const DEMO_TRACKING_ORDERS: Record<string, Omit<ShadowfaxTrackingResponse, 'configured' | 'partner'>> = {
	SF9012345678: {
		awb: 'SF9012345678',
		orderReference: 'EEHA-2026120101',
		status: 'delivered',
		statusDisplay: 'Delivered (Demo)',
		destinationPincode: 560038,
		lastUpdatedAt: '2026-12-03T15:20:00Z',
		message: 'Demo tracking timeline (configure SHADOWFAX_TOKEN for live Shadowfax updates).',
		events: [
			{
				statusId: 'picked',
				status: 'Picked Up',
				location: 'BENGALURU ORIGIN HUB',
				remarks: 'Parcel collected from Eeha fulfilment studio',
				created: '2026-12-01T11:15:00Z',
			},
			{
				statusId: 'recd_at_fwd_hub',
				status: 'Received At Forward Hub',
				location: 'INDIRANAGAR HUB, BENGALURU',
				remarks: 'Sorted for local delivery',
				created: '2026-12-02T20:40:00Z',
			},
			{
				statusId: 'out_for_delivery',
				status: 'Out For Delivery',
				location: 'INDIRANAGAR, BENGALURU',
				remarks: 'Rider assigned for doorstep delivery',
				created: '2026-12-03T09:10:00Z',
			},
			{
				statusId: 'delivered',
				status: 'Delivered',
				location: 'BENGALURU 560038',
				remarks: 'Delivered to recipient',
				created: '2026-12-03T15:20:00Z',
			},
		],
	},
	SF9087654321: {
		awb: 'SF9087654321',
		orderReference: 'EEHA-2026120802',
		status: 'out_for_delivery',
		statusDisplay: 'Out For Delivery (Demo)',
		destinationPincode: 400051,
		lastUpdatedAt: '2026-12-10T09:30:00Z',
		message: 'Demo tracking timeline (configure SHADOWFAX_TOKEN for live Shadowfax updates).',
		events: [
			{
				statusId: 'picked',
				status: 'Picked Up',
				location: 'BENGALURU ORIGIN HUB',
				remarks: 'Parcel collected from Eeha fulfilment studio',
				created: '2026-12-08T12:00:00Z',
			},
			{
				statusId: 'in_transit',
				status: 'In Transit',
				location: 'MUMBAI GATEWAY HUB',
				remarks: 'Arrived at destination city hub',
				created: '2026-12-09T21:15:00Z',
			},
			{
				statusId: 'out_for_delivery',
				status: 'Out For Delivery',
				location: 'BKC, MUMBAI 400051',
				remarks: 'Scheduled for delivery today',
				created: '2026-12-10T09:30:00Z',
			},
		],
	},
};

/** Checks Shadowfax forward delivery serviceability for a 6-digit Indian PIN code. */
export async function checkShadowfaxServiceability(rawPincode: string): Promise<ShadowfaxServiceabilityResponse> {
	const pincode = rawPincode.trim();
	const token = getToken();

	if (!token) {
		if (isDemoEnabled()) {
			const unserviceable = pincode === '999999' || pincode === '000000';
			return {
				configured: true,
				partner: 'Shadowfax',
				pincode,
				serviceable: !unserviceable,
				services: unserviceable ? [] : ['Regular', 'Surface'],
				estimatedDays: unserviceable ? null : '2–4 business days',
				message: unserviceable
					? `Demo mode: ${pincode} is outside the Shadowfax demo network.`
					: `Demo mode: Shadowfax delivers to ${pincode} (Regular, Surface).`,
			};
		}

		return {
			configured: false,
			partner: 'Shadowfax',
			pincode,
			serviceable: null,
			services: [],
			estimatedDays: null,
			message: 'Shadowfax live PIN code verification is not configured yet. Delivery availability is confirmed at checkout.',
		};
	}

	const url = `${getApiBase()}/v1/clients/serviceability/?service=customer_delivery&pincodes=${encodeURIComponent(pincode)}`;
	const response = await fetch(url, {
		headers: shadowfaxHeaders(token),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});

	if (!response.ok) {
		throw new Error(`Shadowfax serviceability failed with status ${response.status}`);
	}

	const payload = (await response.json()) as Array<{ code?: number | string; services?: string[] }> | { results?: Array<{ code?: number | string; services?: string[] }> };
	const list = Array.isArray(payload) ? payload : Array.isArray(payload?.results) ? payload.results : [];
	const match = list.find(entry => String(entry.code ?? '').trim() === pincode);
	const services = Array.isArray(match?.services) ? match.services.filter(Boolean) : [];
	const serviceable = Boolean(match && services.length > 0);

	return {
		configured: true,
		partner: 'Shadowfax',
		pincode,
		serviceable,
		services,
		estimatedDays: serviceable ? '2–5 business days' : null,
		message: serviceable
			? `Shadowfax delivers to ${pincode} (${services.join(', ')}).`
			: `Delivery to ${pincode} is not currently available via Shadowfax.`,
	};
}

/** Fetches Shadowfax v4 tracking milestones for an AWB, omitting PII fields. */
export async function trackShadowfaxShipment(rawAwb: string): Promise<ShadowfaxTrackingResponse> {
	const awb = rawAwb.trim();
	const token = getToken();

	if (!token) {
		if (isDemoEnabled()) {
			const upper = awb.toUpperCase();
			const preset = DEMO_TRACKING_ORDERS[upper];
			if (preset) {
				return {
					configured: true,
					partner: 'Shadowfax',
					...preset,
				};
			}
			if (upper === 'NOTFOUND' || upper === 'INVALID') {
				return {
					configured: true,
					partner: 'Shadowfax',
					awb,
					status: 'not_found',
					statusDisplay: 'Shipment not found (Demo)',
					events: [],
					message: `No Shadowfax shipment found for AWB ${awb}. Try SF9012345678 or SF9087654321.`,
				};
			}
			return {
				configured: true,
				partner: 'Shadowfax',
				awb,
				status: 'in_transit',
				statusDisplay: 'In Transit (Demo)',
				destinationPincode: 560001,
				lastUpdatedAt: new Date().toISOString(),
				message: 'Demo tracking timeline. Try SF9012345678 or SF9087654321 for full sample orders.',
				events: [
					{
						statusId: 'picked',
						status: 'Picked Up',
						location: 'BENGALURU ORIGIN HUB',
						remarks: 'Parcel collected from Eeha studio',
						created: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
					},
					{
						statusId: 'in_transit',
						status: 'In Transit',
						location: 'TRANSIT SORTING FACILITY',
						remarks: 'En route to destination city',
						created: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
					},
				],
			};
		}

		return {
			configured: false,
			partner: 'Shadowfax',
			awb,
			status: 'unconfigured',
			statusDisplay: 'Tracking unavailable',
			events: [],
			message: 'Shadowfax live tracking is not configured yet. Please contact support with your order reference.',
		};
	}

	const url = `${getApiBase()}/v4/clients/orders/${encodeURIComponent(awb)}/track/`;
	const response = await fetch(url, {
		headers: shadowfaxHeaders(token),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});

	if (response.status === 404) {
		return {
			configured: true,
			partner: 'Shadowfax',
			awb,
			status: 'not_found',
			statusDisplay: 'Shipment not found',
			events: [],
			message: `No Shadowfax shipment found for AWB ${awb}. Please check the tracking number and try again.`,
		};
	}

	if (!response.ok) {
		throw new Error(`Shadowfax tracking failed with status ${response.status}`);
	}

	const data = (await response.json()) as {
		order_details?: {
			awb_number?: string;
			client_order_id?: string;
			status?: string;
			status_display?: string;
			destination_pincode?: number | string;
			status_last_updated_at?: string;
		};
		tracking_details?: Array<{
			status_id?: string;
			status?: string;
			location?: string;
			remarks?: string;
			created?: string;
		}>;
	};

	const details = data.order_details ?? {};
	const events: ShadowfaxTrackingEvent[] = Array.isArray(data.tracking_details)
		? data.tracking_details.map(item => ({
			statusId: String(item.status_id ?? ''),
			status: String(item.status ?? ''),
			location: String(item.location ?? ''),
			remarks: String(item.remarks ?? ''),
			created: String(item.created ?? ''),
		}))
		: [];

	return {
		configured: true,
		partner: 'Shadowfax',
		awb: String(details.awb_number ?? awb),
		orderReference: details.client_order_id ? String(details.client_order_id) : undefined,
		status: String(details.status ?? 'in_transit'),
		statusDisplay: String(details.status_display ?? details.status ?? 'In transit'),
		destinationPincode: details.destination_pincode,
		lastUpdatedAt: details.status_last_updated_at,
		events,
	};
}

/** Creates a forward shipment order on Shadowfax v3 and updates the PocketBase order if available. */
export async function createShadowfaxShipment(input: CreateShadowfaxShipmentInput): Promise<CreateShadowfaxShipmentResult> {
	const token = getToken();
	if (!token) {
		throw new Error('SHADOWFAX_TOKEN is not configured');
	}

	const pickupName = process.env.SHADOWFAX_PICKUP_NAME?.trim() || 'Eeha';
	const pickupContact =
		process.env.SHADOWFAX_PICKUP_CONTACT?.trim() || process.env.SHADOWFAX_PICKUP_PHONE?.trim() || '';
	const pickupAddress = process.env.SHADOWFAX_PICKUP_ADDRESS?.trim() || '';
	const pickupCity = process.env.SHADOWFAX_PICKUP_CITY?.trim() || '';
	const pickupState = process.env.SHADOWFAX_PICKUP_STATE?.trim() || '';
	const pickupPincode = Number(
		process.env.SHADOWFAX_PICKUP_PINCODE?.trim() || process.env.SHADOWFAX_ORIGIN_PIN?.trim() || 0,
	);

	if (!pickupContact || !pickupAddress || !pickupCity || !pickupState || !pickupPincode) {
		throw new Error('Shadowfax pickup warehouse details (SHADOWFAX_PICKUP_*) are not configured');
	}

	const paymentMode = input.paymentMode === 'cod' ? 'cod' : 'prepaid';
	const payload = {
		customer_details: {
			name: input.customer.name,
			contact: input.customer.contact,
			...(input.customer.alternateContact ? { alternate_contact: input.customer.alternateContact } : {}),
			address_line_1: input.customer.addressLine1,
			...(input.customer.addressLine2 ? { address_line_2: input.customer.addressLine2 } : {}),
			city: input.customer.city,
			state: input.customer.state,
			pincode: Number(input.customer.pincode),
		},
		order_details: {
			client_order_id: input.orderReference,
			product_value: input.productValueInRupees,
			payment_mode: paymentMode,
			cod_amount: paymentMode === 'cod' ? Math.max(1, input.codAmountInRupees ?? input.productValueInRupees) : 0,
			order_service: input.orderService || 'Regular',
			actual_weight: input.weightGrams ?? 500,
		},
		pickup_details: {
			pickup_type: 'seller',
			name: pickupName,
			contact: pickupContact,
			address_line_1: pickupAddress,
			city: pickupCity,
			state: pickupState,
			pincode: pickupPincode,
		},
		return_details: {
			return_type: 'seller',
			name: pickupName,
			contact: pickupContact,
			address_line_1: pickupAddress,
			city: pickupCity,
			state: pickupState,
			pincode: pickupPincode,
		},
		product_details: input.items.map(item => ({
			sku_id: item.skuId,
			sku_name: item.name,
			price: item.priceInRupees,
			quantity: item.quantity,
			...(item.category ? { category: item.category } : {}),
		})),
	};

	const response = await fetch(`${getApiBase()}/v3/clients/orders/`, {
		method: 'POST',
		headers: shadowfaxHeaders(token, true),
		body: JSON.stringify(payload),
		signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
	});

	const data = (await response.json().catch(() => null)) as {
		message?: string;
		data?: { awb_number?: string };
		awb_number?: string;
		errors?: unknown;
	} | null;

	const awbNumber = String(data?.data?.awb_number ?? data?.awb_number ?? '');

	if (!response.ok || data?.message === 'Failure' || !awbNumber) {
		logger.error('Shadowfax shipment creation failed', { status: response.status, data });
		throw new Error(data?.errors ? `Shadowfax rejected shipment: ${JSON.stringify(data.errors)}` : 'Could not create Shadowfax shipment');
	}

	await syncOrderShipmentInPocketBase({
		orderReference: input.orderReference,
		awbNumber,
		shipmentStatus: 'Shipment created',
	});

	return {
		awbNumber,
		orderReference: input.orderReference,
		raw: data,
	};
}

/** Updates a PocketBase `orders` record with Shadowfax tracking details when the collection supports it. */
export async function syncOrderShipmentInPocketBase({
	orderReference,
	awbNumber,
	shipmentStatus,
}: {
	orderReference?: string;
	awbNumber?: string;
	shipmentStatus?: string;
}): Promise<boolean> {
	if (!process.env.PB_SUPERUSER_EMAIL || !process.env.PB_SUPERUSER_PASSWORD) {
		return false;
	}

	try {
		let filter = '';
		if (orderReference) {
			filter = pocketbaseAdmin.filter('order_reference = {:orderReference}', { orderReference });
		} else if (awbNumber) {
			filter = pocketbaseAdmin.filter('tracking_number = {:awbNumber}', { awbNumber });
		}
		if (!filter) return false;

		const list = await pocketbaseAdmin.listRecords<{ id: string }>('orders', {
			page: 1,
			perPage: 1,
			filter,
		});
		const record = list.items[0];
		if (!record) return false;

		await pocketbaseAdmin.updateRecord('orders', record.id, {
			...(awbNumber ? { tracking_number: awbNumber } : {}),
			delivery_partner: 'Shadowfax',
			...(shipmentStatus ? { status: shipmentStatus, shipment_status: shipmentStatus } : {}),
		});
		return true;
	} catch (error) {
		logger.warn('Could not sync Shadowfax shipment into PocketBase orders collection', error);
		return false;
	}
}

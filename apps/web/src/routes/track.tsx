import { Link, useSearchParams } from 'react-router';
import type { Route } from './+types/track';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { PincodeChecker } from '@/components/delivery/pincode-checker';
import { ShipmentTracker } from '@/components/delivery/shipment-tracker';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo(
		{ matches, location },
		{
			title: 'Track Your Order & Delivery — Eeha',
			description: 'Track your Eeha shipment with Shadowfax or check delivery serviceability for your PIN code.',
			image: HERO_IMAGE,
		},
	);
}

export default function TrackOrderPage() {
	const [params] = useSearchParams();
	const awb = params.get('awb') || '';

	return (
		<main className="section-rail help-content">
			<p className="eyebrow">DELIVERY PARTNER · SHADOWFAX</p>
			<h1>Track your delivery.</h1>
			<p>
				We partner with <strong>Shadowfax</strong> for reliable doorstep delivery across India.
				Enter your tracking number (AWB) from your dispatch confirmation to see live updates, or check
				delivery availability for your PIN code.
			</p>

			<section>
				<h2>Check shipment status.</h2>
				<ShipmentTracker defaultAwb={awb} />
			</section>

			<section>
				<h2>Check PIN code serviceability.</h2>
				<PincodeChecker />
			</section>

			<section>
				<h2>Looking for your order reference?</h2>
				<p>
					Signed-in shoppers can view past orders and tracking numbers in{' '}
					<Link className="text-link" to="/account?section=orders">My orders ↗</Link>. Need help with
					a shipment? Visit <Link className="text-link" to="/help#contact">Shopping help ↗</Link>.
				</p>
			</section>
		</main>
	);
}

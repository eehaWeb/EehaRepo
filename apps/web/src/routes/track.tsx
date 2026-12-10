import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { motion } from 'framer-motion';
import type { Route } from './+types/track';
import { seo } from '@/lib/seo';
import { HERO_IMAGE } from '@/constants/store';
import { PincodeChecker } from '@/components/delivery/pincode-checker';
import { ShipmentTracker } from '@/components/delivery/shipment-tracker';
import { EASE_PREMIUM } from '@/components/motion-primitives';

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
	const [params, setParams] = useSearchParams();
	const [isLocalHost, setIsLocalHost] = useState(false);
	const awb = params.get('awb') || '';

	useEffect(() => {
		setIsLocalHost(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
	}, []);

	return (
		<motion.main
			className="section-rail help-content"
			initial={{ opacity: 0, y: 12 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.4, ease: EASE_PREMIUM }}
		>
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
				{isLocalHost && (
					<p className="delivery-result-meta" style={{ marginTop: 12 }}>
						Demo AWBs:{' '}
						<button
							type="button"
							className="text-link order-track-toggle"
							onClick={() => setParams({ awb: 'SF9012345678' })}
						>
							SF9012345678 (Delivered)
						</button>{' '}
						·{' '}
						<button
							type="button"
							className="text-link order-track-toggle"
							onClick={() => setParams({ awb: 'SF9087654321' })}
						>
							SF9087654321 (Out for delivery)
						</button>
					</p>
				)}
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
		</motion.main>
	);
}

import { useCallback, useEffect, useState } from 'react';
import { PackageSearch, Truck } from 'lucide-react';

type TrackingEvent = {
	statusId: string;
	status: string;
	location: string;
	remarks: string;
	created: string;
};

type TrackingResult = {
	configured: boolean;
	partner: string;
	awb: string;
	orderReference?: string;
	status: string;
	statusDisplay: string;
	destinationPincode?: number | string;
	lastUpdatedAt?: string;
	events: TrackingEvent[];
	message?: string;
};

const formatTimestamp = (value: string) => {
	if (!value) return '';
	const parsed = new Date(value);
	if (Number.isNaN(parsed.getTime())) return value;
	return parsed.toLocaleString('en-IN', {
		dateStyle: 'medium',
		timeStyle: 'short',
	});
};

export function ShipmentTracker({
	defaultAwb = '',
	compact = false,
}: {
	defaultAwb?: string;
	compact?: boolean;
}) {
	const [awb, setAwb] = useState(defaultAwb);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [result, setResult] = useState<TrackingResult | null>(null);

	const runTrack = useCallback(async (rawAwb: string) => {
		const cleaned = rawAwb.trim();
		if (!cleaned) {
			setError('Enter your Shadowfax tracking number (AWB).');
			setResult(null);
			return;
		}

		setBusy(true);
		setError('');

		try {
			const response = await fetch('/api/shadowfax/track', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ awb: cleaned }),
			});
			const data = (await response.json().catch(() => null)) as (TrackingResult & { error?: string }) | null;

			if (!response.ok || !data) {
				setError(data?.error || 'Could not track this shipment right now.');
				setResult(null);
				return;
			}

			setResult(data);
		} catch {
			setError('Could not reach tracking service. Please try again.');
			setResult(null);
		} finally {
			setBusy(false);
		}
	}, []);

	useEffect(() => {
		if (defaultAwb.trim()) {
			setAwb(defaultAwb.trim());
			void runTrack(defaultAwb);
		}
	}, [defaultAwb, runTrack]);

	return (
		<div className={compact ? 'tracker-panel tracker-panel-compact' : 'tracker-panel'}>
			{!compact && (
				<div className="delivery-box-head">
					<Truck size={18} aria-hidden="true" />
					<span>Live shipment tracking via <strong>Shadowfax</strong></span>
				</div>
			)}

			<form
				className="tracker-form"
				onSubmit={(event) => {
					event.preventDefault();
					void runTrack(awb);
				}}
			>
				<label className="sr-only" htmlFor={compact ? `awb-${defaultAwb || 'input'}` : 'track-awb-input'}>
					Shadowfax AWB number
				</label>
				<div className="pincode-input-wrap">
					<PackageSearch size={16} aria-hidden="true" />
					<input
						id={compact ? `awb-${defaultAwb || 'input'}` : 'track-awb-input'}
						type="text"
						placeholder="Enter Shadowfax AWB (e.g. SF1234567890)"
						value={awb}
						onChange={(event) => {
							setAwb(event.target.value);
							if (error) setError('');
						}}
					/>
				</div>
				<button className="button" type="submit" disabled={busy}>
					{busy ? 'Tracking…' : 'Track shipment ↗'}
				</button>
			</form>

			{error && <p className="error-message delivery-feedback" role="alert">{error}</p>}

			{result && (
				<div className="tracking-card" role="status">
					<div className="tracking-card-head">
						<div>
							<p className="eyebrow">AWB {result.awb}</p>
							<h3>{result.statusDisplay}</h3>
						</div>
						{result.destinationPincode && (
							<span className="tracking-pill">PIN {result.destinationPincode}</span>
						)}
					</div>

					{result.message && <p className="delivery-result-meta">{result.message}</p>}

					{result.events.length > 0 && (
						<ol className="tracking-timeline">
							{[...result.events].reverse().map((event, index) => (
								<li key={`${event.created}-${event.statusId}-${index}`}>
									<div className="tracking-dot" aria-hidden="true" />
									<div>
										<strong>{event.status || event.statusId}</strong>
										{(event.location || event.remarks) && (
											<p>
												{[event.location, event.remarks].filter(Boolean).join(' · ')}
											</p>
										)}
										{event.created && <time>{formatTimestamp(event.created)}</time>}
									</div>
								</li>
							))}
						</ol>
					)}
				</div>
			)}
		</div>
	);
}

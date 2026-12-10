import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Truck } from 'lucide-react';

const STORAGE_KEY = 'eeha-delivery-pincode';
const PINCODE_RE = /^\d{6}$/;

type ServiceabilityResult = {
	configured: boolean;
	partner: string;
	pincode: string;
	serviceable: boolean | null;
	services: string[];
	estimatedDays: string | null;
	message: string;
};

export function PincodeChecker({
	compact = false,
	pincodeOverride,
}: {
	compact?: boolean;
	pincodeOverride?: string;
}) {
	const [pincode, setPincode] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const [result, setResult] = useState<ServiceabilityResult | null>(null);

	const runCheck = useCallback(async (rawPin: string) => {
		const cleaned = rawPin.trim();
		if (!PINCODE_RE.test(cleaned)) {
			setError('Enter a valid 6-digit PIN code.');
			setResult(null);
			return;
		}

		setBusy(true);
		setError('');

		try {
			localStorage.setItem(STORAGE_KEY, cleaned);
		} catch {
			// Ignore storage errors in private browsing modes.
		}

		try {
			const response = await fetch(`/api/shadowfax/serviceability/${encodeURIComponent(cleaned)}`);
			const data = (await response.json().catch(() => null)) as (ServiceabilityResult & { error?: string }) | null;

			if (!response.ok || !data) {
				setError(data?.error || 'Could not check delivery for this PIN code right now.');
				setResult(null);
				return;
			}

			setResult(data);
		} catch {
			setError('Could not check delivery availability. Please try again.');
			setResult(null);
		} finally {
			setBusy(false);
		}
	}, []);

	useEffect(() => {
		const candidate = pincodeOverride?.trim() || '';
		if (PINCODE_RE.test(candidate)) {
			setPincode(candidate);
			void runCheck(candidate);
			return;
		}
		try {
			const saved = localStorage.getItem(STORAGE_KEY) || '';
			if (PINCODE_RE.test(saved)) {
				setPincode(saved);
				void runCheck(saved);
			}
		} catch {
			// Ignore storage errors.
		}
	}, [pincodeOverride, runCheck]);

	return (
		<div className={compact ? 'delivery-box delivery-box-compact' : 'delivery-box'}>
			<div className="delivery-box-head">
				<Truck size={16} aria-hidden="true" />
				<span>Delivery by <strong>Shadowfax</strong></span>
			</div>
			<form
				className="pincode-form"
				onSubmit={(event) => {
					event.preventDefault();
					void runCheck(pincode);
				}}
			>
				<label className="sr-only" htmlFor={compact ? 'cart-pincode-input' : 'product-pincode-input'}>
					Delivery PIN code
				</label>
				<div className="pincode-input-wrap">
					<MapPin size={15} aria-hidden="true" />
					<input
						id={compact ? 'cart-pincode-input' : 'product-pincode-input'}
						type="text"
						inputMode="numeric"
						maxLength={6}
						placeholder="Enter 6-digit PIN code"
						value={pincode}
						onChange={(event) => {
							setPincode(event.target.value.replace(/\D/g, '').slice(0, 6));
							if (error) setError('');
						}}
					/>
				</div>
				<button className="button outline pincode-button" type="submit" disabled={busy}>
					{busy ? 'Checking…' : 'Check'}
				</button>
			</form>
			{error && <p className="error-message delivery-feedback" role="alert">{error}</p>}
			{result && (
				<div
					className={
						result.serviceable === false
							? 'delivery-result delivery-result-unavailable'
							: 'delivery-result'
					}
					role="status"
				>
					{result.serviceable === true ? (
						<>
							<p className="delivery-result-title">
								<CheckCircle2 size={15} aria-hidden="true" />
								<span>Deliverable to {result.pincode}</span>
							</p>
							<p className="delivery-result-meta">
								Estimated delivery in {result.estimatedDays || '2–5 business days'} via Shadowfax
								{result.services.length ? ` (${result.services.join(', ')})` : ''}.
							</p>
						</>
					) : (
						<p className="delivery-result-meta">{result.message}</p>
					)}
				</div>
			)}
		</div>
	);
}

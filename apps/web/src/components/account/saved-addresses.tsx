import { useEffect, useState } from 'react';
import { MapPin, Plus } from 'lucide-react';
import {
	type AddressInput,
	type SavedAddress,
	formatAddressLines,
	useSavedAddresses,
} from '@/hooks/use-saved-addresses';

const emptyInput = (defaultName = ''): AddressInput => ({
	label: 'Home',
	fullName: defaultName,
	phone: '',
	addressLine1: '',
	addressLine2: '',
	city: '',
	state: '',
	pincode: '',
	isDefault: true,
});

const toInput = (address: SavedAddress): AddressInput => ({
	label: address.label,
	fullName: address.fullName,
	phone: address.phone,
	addressLine1: address.addressLine1,
	addressLine2: address.addressLine2,
	city: address.city,
	state: address.state,
	pincode: address.pincode,
	isDefault: address.isDefault,
});

export function AddressForm({
	initial,
	defaultName = '',
	submitLabel = 'Save address ↗',
	showDefaultToggle = true,
	onSubmit,
	onCancel,
}: {
	initial?: SavedAddress | null;
	defaultName?: string;
	submitLabel?: string;
	showDefaultToggle?: boolean;
	onSubmit: (input: AddressInput) => Promise<void>;
	onCancel?: () => void;
}) {
	const [form, setForm] = useState<AddressInput>(() => (initial ? toInput(initial) : emptyInput(defaultName)));
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');

	useEffect(() => {
		setForm(initial ? toInput(initial) : emptyInput(defaultName));
	}, [initial, defaultName]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!/^\d{6}$/.test(form.pincode.trim())) {
			setError('Enter a valid 6-digit PIN code.');
			return;
		}
		if (form.phone.replace(/\D/g, '').length < 10) {
			setError('Enter a valid 10-digit mobile number.');
			return;
		}

		setBusy(true);
		setError('');
		try {
			await onSubmit(form);
		} catch {
			setError('Could not save this address. Please check the fields and try again.');
		} finally {
			setBusy(false);
		}
	};

	return (
		<form className="form-fields address-form" onSubmit={handleSubmit}>
			<div className="address-form-grid">
				<label>
					Address label
					<input
						name="label"
						maxLength={40}
						placeholder="Home, Work, etc."
						value={form.label}
						onChange={event => setForm({ ...form, label: event.target.value })}
					/>
				</label>
				<label>
					Full name
					<input
						name="fullName"
						required
						maxLength={120}
						autoComplete="name"
						value={form.fullName}
						onChange={event => setForm({ ...form, fullName: event.target.value })}
					/>
				</label>
			</div>

			<div className="address-form-grid">
				<label>
					Mobile number
					<input
						name="phone"
						type="tel"
						required
						maxLength={20}
						autoComplete="tel"
						placeholder="10-digit mobile number"
						value={form.phone}
						onChange={event => setForm({ ...form, phone: event.target.value })}
					/>
				</label>
				<label>
					PIN code
					<input
						name="pincode"
						required
						inputMode="numeric"
						maxLength={6}
						autoComplete="postal-code"
						placeholder="6-digit PIN code"
						value={form.pincode}
						onChange={event => setForm({ ...form, pincode: event.target.value.replace(/\D/g, '').slice(0, 6) })}
					/>
				</label>
			</div>

			<label>
				Address line 1
				<input
					name="addressLine1"
					required
					maxLength={255}
					autoComplete="address-line1"
					placeholder="House / flat no., building, street"
					value={form.addressLine1}
					onChange={event => setForm({ ...form, addressLine1: event.target.value })}
				/>
			</label>

			<label>
				Address line 2 (optional)
				<input
					name="addressLine2"
					maxLength={255}
					autoComplete="address-line2"
					placeholder="Area, landmark"
					value={form.addressLine2}
					onChange={event => setForm({ ...form, addressLine2: event.target.value })}
				/>
			</label>

			<div className="address-form-grid">
				<label>
					City
					<input
						name="city"
						required
						maxLength={80}
						autoComplete="address-level2"
						value={form.city}
						onChange={event => setForm({ ...form, city: event.target.value })}
					/>
				</label>
				<label>
					State
					<input
						name="state"
						required
						maxLength={80}
						autoComplete="address-level1"
						value={form.state}
						onChange={event => setForm({ ...form, state: event.target.value })}
					/>
				</label>
			</div>

			{showDefaultToggle && (
				<label className="address-checkbox">
					<input
						type="checkbox"
						checked={form.isDefault}
						onChange={event => setForm({ ...form, isDefault: event.target.checked })}
					/>
					<span>Use as my default delivery address</span>
				</label>
			)}

			{error && <p className="error-message" role="alert">{error}</p>}

			<div className="address-form-actions">
				<button className="button" type="submit" disabled={busy}>
					{busy ? 'Saving…' : submitLabel}
				</button>
				{onCancel && (
					<button className="button outline" type="button" onClick={onCancel}>
						Cancel
					</button>
				)}
			</div>
		</form>
	);
}

export function SavedAddresses({ defaultName = '' }: { defaultName?: string }) {
	const { addresses, isLoading, saveAddress, setDefault, removeAddress } = useSavedAddresses();
	const [editing, setEditing] = useState<SavedAddress | null>(null);
	const [adding, setAdding] = useState(false);
	const [feedback, setFeedback] = useState('');

	return (
		<section className="account-orders">
			<div className="section-heading">
				<h2>Saved addresses.</h2>
				{!adding && !editing && (
					<button
						type="button"
						className="button outline"
						onClick={() => {
							setAdding(true);
							setFeedback('');
						}}
					>
						<Plus size={15} aria-hidden="true" />
						Add new address
					</button>
				)}
			</div>

			<p className="address-intro">
				Save your delivery addresses to your account so your PIN code and shipping details are ready whenever you order.
			</p>

			{(adding || editing) && (
				<div className="address-editor-card">
					<h3>{editing ? 'Edit delivery address' : 'Add delivery address'}</h3>
					<AddressForm
						initial={editing}
						defaultName={defaultName}
						submitLabel={editing ? 'Update address ↗' : 'Save address ↗'}
						onSubmit={async (input) => {
							await saveAddress(input, editing?.id);
							setAdding(false);
							setEditing(null);
							setFeedback(editing ? 'Delivery address updated.' : 'Delivery address saved to your account.');
						}}
						onCancel={() => {
							setAdding(false);
							setEditing(null);
						}}
					/>
				</div>
			)}

			{feedback && <p className="feedback" role="status">{feedback}</p>}

			{isLoading ? (
				<p role="status">Loading your saved addresses…</p>
			) : !addresses.length && !adding ? (
				<div className="empty-state account-empty">
					<h2>No saved addresses yet.</h2>
					<p>Add your delivery address once and reuse it on every order.</p>
					<button className="button" type="button" onClick={() => setAdding(true)}>
						Add delivery address ↗
					</button>
				</div>
			) : (
				<div className="address-grid">
					{addresses.map((address) => {
						const lines = formatAddressLines(address);
						return (
							<article className="address-card" key={address.id}>
								<div className="address-card-head">
									<span className="address-label-pill">
										<MapPin size={13} aria-hidden="true" />
										{address.label}
									</span>
									{address.isDefault && <span className="tracking-pill">Default</span>}
								</div>
								<p className="address-recipient">{lines.recipient}</p>
								<p className="address-lines">{lines.street}</p>
								<p className="address-lines">{lines.cityStatePin}</p>
								<div className="address-card-actions">
									{!address.isDefault && (
										<button
											type="button"
											className="text-link order-track-toggle"
											onClick={async () => {
												await setDefault(address.id);
												setFeedback(`Set "${address.label}" as your default delivery address.`);
											}}
										>
											Set default
										</button>
									)}
									<button
										type="button"
										className="text-link order-track-toggle"
										onClick={() => {
											setEditing(address);
											setAdding(false);
											setFeedback('');
										}}
									>
										Edit
									</button>
									<button
										type="button"
										className="remove-button"
										onClick={async () => {
											await removeAddress(address.id);
											setFeedback('Address removed.');
										}}
									>
										Delete
									</button>
								</div>
							</article>
						);
					})}
				</div>
			)}
		</section>
	);
}

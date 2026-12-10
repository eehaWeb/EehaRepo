import { useCallback, useEffect, useMemo, useState } from 'react';
import type { RecordModel } from 'pocketbase';
import { ClientResponseError } from 'pocketbase';
import { useAuth } from '@/hooks/use-auth';
import { usePocketbaseRecords } from '@/hooks/use-pocketbase-records';
import { pocketbaseClient as pb } from '@/lib/pocketbase-client';

export type SavedAddress = {
	id: string;
	label: string;
	fullName: string;
	phone: string;
	addressLine1: string;
	addressLine2: string;
	city: string;
	state: string;
	pincode: string;
	isDefault: boolean;
	source: 'pocketbase' | 'local';
};

export type AddressInput = {
	label: string;
	fullName: string;
	phone: string;
	addressLine1: string;
	addressLine2: string;
	city: string;
	state: string;
	pincode: string;
	isDefault: boolean;
};

export const DELIVERY_PINCODE_STORAGE_KEY = 'eeha-delivery-pincode';
const LOCAL_ADDRESS_PREFIX = 'eeha-saved-addresses:';

const storageKeyForUser = (userId?: string | null) => `${LOCAL_ADDRESS_PREFIX}${userId || 'guest'}`;

const recordToAddress = (record: RecordModel): SavedAddress => ({
	id: record.id,
	label: String(record.label || 'Home'),
	fullName: String(record.full_name || ''),
	phone: String(record.phone || ''),
	addressLine1: String(record.address_line_1 || ''),
	addressLine2: String(record.address_line_2 || ''),
	city: String(record.city || ''),
	state: String(record.state || ''),
	pincode: String(record.pincode || ''),
	isDefault: Boolean(record.is_default),
	source: 'pocketbase',
});

const addressToPocketBasePayload = (input: AddressInput, ownerId: string) => ({
	owner: ownerId,
	label: input.label.trim() || 'Home',
	full_name: input.fullName.trim(),
	phone: input.phone.trim(),
	address_line_1: input.addressLine1.trim(),
	address_line_2: input.addressLine2.trim(),
	city: input.city.trim(),
	state: input.state.trim(),
	pincode: input.pincode.trim(),
	is_default: input.isDefault,
});

const readLocalAddresses = (userId?: string | null): SavedAddress[] => {
	if (typeof window === 'undefined') return [];
	try {
		const raw = localStorage.getItem(storageKeyForUser(userId));
		if (!raw) return [];
		const parsed = JSON.parse(raw) as SavedAddress[];
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
};

const writeLocalAddresses = (userId: string | null | undefined, items: SavedAddress[]) => {
	if (typeof window === 'undefined') return;
	try {
		localStorage.setItem(storageKeyForUser(userId), JSON.stringify(items));
	} catch {
		// Ignore private browsing storage failures.
	}
};

export const syncDeliveryPincode = (pincode: string) => {
	if (typeof window === 'undefined' || !/^\d{6}$/.test(pincode.trim())) return;
	try {
		localStorage.setItem(DELIVERY_PINCODE_STORAGE_KEY, pincode.trim());
	} catch {
		// Ignore storage failures.
	}
};

export const formatAddressLines = (address: Pick<SavedAddress, 'fullName' | 'phone' | 'addressLine1' | 'addressLine2' | 'city' | 'state' | 'pincode'>) => {
	const street = [address.addressLine1, address.addressLine2].filter(Boolean).join(', ');
	const cityStatePin = [[address.city, address.state].filter(Boolean).join(', '), address.pincode].filter(Boolean).join(' – ');
	return {
		recipient: [address.fullName, address.phone].filter(Boolean).join(' · '),
		street,
		cityStatePin,
		fullText: [address.fullName, address.phone, street, cityStatePin].filter(Boolean).join('\n'),
	};
};

const sortAddresses = (items: SavedAddress[]) =>
	[...items].sort((a, b) => Number(b.isDefault) - Number(a.isDefault));

const isMissingCollectionError = (error: unknown) =>
	error instanceof ClientResponseError && error.status === 404;

export function useSavedAddresses() {
	const { user, isAuthed, isLoading: authLoading } = useAuth();
	const [localItems, setLocalItems] = useState<SavedAddress[]>([]);

	const pbAddresses = usePocketbaseRecords('addresses', {
		enabled: isAuthed,
		sort: '-is_default,-created',
		filter: user?.id ? pb.filter('owner = {:owner}', { owner: user.id }) : undefined,
	});

	const useLocalFallback = !isAuthed || isMissingCollectionError(pbAddresses.error);

	useEffect(() => {
		setLocalItems(readLocalAddresses(user?.id));
	}, [user?.id]);

	const addresses = useMemo(() => {
		if (!useLocalFallback) {
			return sortAddresses(pbAddresses.records.map(recordToAddress));
		}
		return sortAddresses(localItems);
	}, [useLocalFallback, pbAddresses.records, localItems]);

	const defaultAddress = useMemo(
		() => addresses.find(item => item.isDefault) ?? addresses[0] ?? null,
		[addresses],
	);

	const saveLocalAddress = useCallback((input: AddressInput, existingId?: string): SavedAddress => {
		const current = readLocalAddresses(user?.id);
		const shouldBeDefault = input.isDefault || current.length === 0;
		const id = existingId || `addr-${Date.now().toString(36)}`;
		const nextItem: SavedAddress = {
			id,
			label: input.label.trim() || 'Home',
			fullName: input.fullName.trim(),
			phone: input.phone.trim(),
			addressLine1: input.addressLine1.trim(),
			addressLine2: input.addressLine2.trim(),
			city: input.city.trim(),
			state: input.state.trim(),
			pincode: input.pincode.trim(),
			isDefault: shouldBeDefault,
			source: 'local',
		};

		const mapped = current
			.map(item => (shouldBeDefault ? { ...item, isDefault: false } : item))
			.filter(item => item.id !== id);
		const updated = sortAddresses([nextItem, ...mapped]);
		writeLocalAddresses(user?.id, updated);
		setLocalItems(updated);
		if (shouldBeDefault) syncDeliveryPincode(nextItem.pincode);
		return nextItem;
	}, [user?.id]);

	const saveAddress = useCallback(async (input: AddressInput, existingId?: string): Promise<SavedAddress> => {
		const shouldBeDefault = input.isDefault || addresses.length === 0;
		const normalized: AddressInput = { ...input, isDefault: shouldBeDefault };

		if (isAuthed && user?.id && !isMissingCollectionError(pbAddresses.error)) {
			try {
				if (shouldBeDefault) {
					await Promise.all(
						pbAddresses.records
							.filter(record => Boolean(record.is_default) && record.id !== existingId)
							.map(record => pbAddresses.update(record.id, { is_default: false })),
					);
				}

				const payload = addressToPocketBasePayload(normalized, user.id);
				const saved = existingId
					? await pbAddresses.update(existingId, payload)
					: await pbAddresses.create(payload);

				if (shouldBeDefault) syncDeliveryPincode(normalized.pincode);
				return recordToAddress(saved);
			} catch (error) {
				if (!isMissingCollectionError(error)) {
					throw error;
				}
			}
		}

		return saveLocalAddress(normalized, existingId);
	}, [addresses.length, isAuthed, user?.id, pbAddresses, saveLocalAddress]);

	const setDefault = useCallback(async (id: string) => {
		const target = addresses.find(item => item.id === id);
		if (!target) return;

		if (!useLocalFallback && target.source === 'pocketbase') {
			await Promise.all(
				pbAddresses.records
					.filter(record => Boolean(record.is_default) && record.id !== id)
					.map(record => pbAddresses.update(record.id, { is_default: false })),
			);
			await pbAddresses.update(id, { is_default: true });
			syncDeliveryPincode(target.pincode);
			return;
		}

		const updated = sortAddresses(
			localItems.map(item => ({ ...item, isDefault: item.id === id })),
		);
		writeLocalAddresses(user?.id, updated);
		setLocalItems(updated);
		syncDeliveryPincode(target.pincode);
	}, [addresses, useLocalFallback, pbAddresses, localItems, user?.id]);

	const removeAddress = useCallback(async (id: string) => {
		const target = addresses.find(item => item.id === id);
		if (!target) return;

		if (!useLocalFallback && target.source === 'pocketbase') {
			await pbAddresses.remove(id);
			return;
		}

		const remaining = localItems.filter(item => item.id !== id);
		if (remaining.length > 0 && !remaining.some(item => item.isDefault)) {
			remaining[0] = { ...remaining[0], isDefault: true };
		}
		writeLocalAddresses(user?.id, remaining);
		setLocalItems(remaining);
	}, [addresses, useLocalFallback, pbAddresses, localItems, user?.id]);

	return {
		addresses,
		defaultAddress,
		isLoading: authLoading || (isAuthed && !useLocalFallback && pbAddresses.isLoading),
		error: useLocalFallback ? null : pbAddresses.error,
		isUsingLocalFallback: useLocalFallback,
		saveAddress,
		setDefault,
		removeAddress,
	};
}

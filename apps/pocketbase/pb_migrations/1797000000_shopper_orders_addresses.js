migrate((app) => {
	const users = app.findCollectionByNameOrId('users');
	const ownerReadRule = "@request.auth.id != '' && owner = @request.auth.id";
	const ownerCreateRule = "@request.auth.id != '' && @request.body.owner = @request.auth.id";

	try {
		app.findCollectionByNameOrId('orders');
	} catch (_) {
		const orders = new Collection({
			name: 'orders',
			type: 'base',
			listRule: ownerReadRule,
			viewRule: ownerReadRule,
			createRule: ownerCreateRule,
			updateRule: null,
			deleteRule: null,
			fields: [
				{ name: 'owner', type: 'relation', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true },
				{ name: 'order_reference', type: 'text', required: true, max: 100 },
				{ name: 'status', type: 'text', max: 80 },
				{ name: 'total_cents', type: 'number', min: 0 },
				{ name: 'currency_code', type: 'text', max: 10 },
				{ name: 'items', type: 'json' },
				{ name: 'shipping_address', type: 'json' },
				{ name: 'delivery_partner', type: 'text', max: 60 },
				{ name: 'tracking_number', type: 'text', max: 100 },
				{ name: 'shipment_status', type: 'text', max: 100 },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
			],
			indexes: ['CREATE UNIQUE INDEX idx_orders_owner_ref ON orders (owner, order_reference)'],
		});
		app.save(orders);
	}

	try {
		app.findCollectionByNameOrId('addresses');
	} catch (_) {
		const addresses = new Collection({
			name: 'addresses',
			type: 'base',
			listRule: ownerReadRule,
			viewRule: ownerReadRule,
			createRule: ownerCreateRule,
			updateRule: ownerReadRule,
			deleteRule: ownerReadRule,
			fields: [
				{ name: 'owner', type: 'relation', collectionId: users.id, maxSelect: 1, required: true, cascadeDelete: true },
				{ name: 'label', type: 'text', max: 40 },
				{ name: 'full_name', type: 'text', required: true, max: 120 },
				{ name: 'phone', type: 'text', required: true, max: 20 },
				{ name: 'address_line_1', type: 'text', required: true, max: 255 },
				{ name: 'address_line_2', type: 'text', max: 255 },
				{ name: 'city', type: 'text', required: true, max: 80 },
				{ name: 'state', type: 'text', required: true, max: 80 },
				{ name: 'pincode', type: 'text', required: true, max: 10 },
				{ name: 'is_default', type: 'bool' },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
			],
			indexes: ['CREATE INDEX idx_addresses_owner ON addresses (owner)'],
		});
		app.save(addresses);
	}
}, (app) => {
	try { app.delete(app.findCollectionByNameOrId('addresses')); } catch (_) {}
	try { app.delete(app.findCollectionByNameOrId('orders')); } catch (_) {}
});

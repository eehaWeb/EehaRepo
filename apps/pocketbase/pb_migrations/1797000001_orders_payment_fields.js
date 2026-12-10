migrate((app) => {
	try {
		const orders = app.findCollectionByNameOrId('orders');
		let changed = false;
		if (!orders.fields.getByName('payment_method')) {
			orders.fields.add(new TextField({ name: 'payment_method', max: 60 }));
			changed = true;
		}
		if (!orders.fields.getByName('payment_id')) {
			orders.fields.add(new TextField({ name: 'payment_id', max: 120 }));
			changed = true;
		}
		if (changed) {
			app.save(orders);
		}
	} catch (_) {
		// Orders collection not present yet; handled by earlier migration.
	}
}, (app) => {
	try {
		const orders = app.findCollectionByNameOrId('orders');
		orders.fields.removeByName('payment_method');
		orders.fields.removeByName('payment_id');
		app.save(orders);
	} catch (_) {}
});

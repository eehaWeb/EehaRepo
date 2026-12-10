import { type RouteConfig, index, route } from '@react-router/dev/routes';

export default [
	index('routes/home.tsx'),
	route('shop', 'routes/shop.tsx'),
	route('product/:handle', 'routes/product.$handle.tsx'),
	route('cart', 'routes/cart.tsx'),
	route('checkout/success', 'routes/checkout.success.tsx'),
	route('checkout/cancelled', 'routes/checkout.cancelled.tsx'),
	route('help', 'routes/help.tsx'),
	route('track', 'routes/track.tsx'),
	route('account', 'routes/account.tsx'),
	route('sitemap.xml', 'routes/sitemap.xml.ts'),
	route('robots.txt', 'routes/robots.txt.ts'),
	route('api/health', 'routes/api.health.ts'),
	route('api/shadowfax/serviceability/:pincode', 'routes/api.shadowfax.serviceability.ts'),
	route('api/shadowfax/track/:awb?', 'routes/api.shadowfax.track.ts'),
	route('api/shadowfax/shipments', 'routes/api.shadowfax.shipments.ts'),
	route('api/shadowfax/webhook', 'routes/api.shadowfax.webhook.ts'),
	route('api/razorpay/order', 'routes/api.razorpay.order.ts'),
	route('api/razorpay/verify', 'routes/api.razorpay.verify.ts'),
	route('api/razorpay/webhook', 'routes/api.razorpay.webhook.ts'),
	route('api/*', 'routes/api.$.ts'),
] satisfies RouteConfig;

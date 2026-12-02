process.env.NODE_ENV = 'production';

import('./apps/web/server.ts').catch((error) => {
  console.error('[Hostinger] Eeha SSR server failed to start', error);
  process.exitCode = 1;
});

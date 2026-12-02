# Repository deployment rules

This project is deployed to Hostinger and must remain compatible with GitHub-based updates.

## Required workflow for every change

1. Keep UI changes in `apps/web/src/components`, `apps/web/src/routes`, `apps/web/src/index.css`, and asset/public files when possible.
2. Do not modify `server.ts`, `server/app.ts`, PocketBase migrations/hooks, routing definitions, API contracts, or ecommerce checkout code unless the task explicitly requires it.
3. Never commit `.env`, private keys, passwords, tokens, `node_modules`, `dist`, or `apps/pocketbase/pb_data`.
4. Preserve existing routes and Hostinger integrations: `/api/*`, `/ws`, `/sitemap.xml`, `/robots.txt`, and hosted checkout redirects.
5. Before pushing: run `npm run verify`; the build must complete without runtime or dependency warnings that affect deployment.
6. For UI-only changes, verify at desktop and mobile widths and confirm navigation, forms, cart, and checkout still work.

## Breaking-change warning signs

Stop and report a warning before implementing or pushing if a change would:
- replace or remove an existing route
- change a loader/action/API response shape
- remove Hostinger, PocketBase, or ecommerce integration code
- require a different Node or package runtime than Node 22.23.5
- commit environment secrets or generated deployment folders
- change the build/start commands or deployment root
- alter checkout success/cancel URLs or payment redirects

## Hostinger Horizons pipeline

- Do not deploy directly from `main` unless a GitHub verification check has passed.
- Keep production publishing as a Hostinger action; UI changes must be previewed in Hostinger before Publish.
- Preserve Hostinger catalog IDs, ecommerce API URLs, checkout routes, database records, PocketBase/server contracts, and analytics tracking.
- Do not add custom deployment scripts that replace or overwrite Hostinger-managed backend resources.

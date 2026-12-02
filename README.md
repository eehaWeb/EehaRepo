# Eeha Site

## Local development

Use Node 22.23.5:

```sh
nvm use
cp apps/web/.env.example apps/web/.env
npm install
npm run dev
```

The web app runs on port `3000` and PocketBase on port `8090`.

## Safe update workflow

1. Make UI changes only when possible.
2. Run `npm run verify`.
3. Review `git diff` and confirm no `.env`, generated files, or secrets are staged.
4. Commit the change.
5. Push `main` to GitHub:

```sh
git push origin main
```

## Hostinger deployment requirements

- Runtime: Node.js `22.23.5` or newer compatible 22.x/24.x release.
- Install command: `npm install`
- Build command: `npm run build`
- Start command: `npm run start`
- Required server environment variables: configure PocketBase credentials and URLs in Hostinger environment settings, never in Git.

PocketBase must be reachable at the deployed `POCKETBASE_URL`. Keep existing routes and server integrations intact; UI-only changes should not alter API, routing, checkout, or PocketBase contracts.

## GitHub → Hostinger Horizons pipeline

Use a preview-first workflow:

1. Create a feature branch for UI work.
2. Push the branch and open a pull request.
3. GitHub Actions runs `npm run verify` automatically.
4. Merge only after the verification check passes.
5. In Hostinger Horizons, connect this GitHub repository and select the `main` branch.
6. Open the generated preview in Hostinger before publishing.
7. Click Publish in Hostinger when the preview is correct.

The existing Hostinger ecommerce store ID, catalog, checkout, database, analytics, and admin integrations must remain unchanged. UI-only changes should touch components, routes for presentation, styles, and public assets—not API endpoints or server integrations.

GitHub Actions does not publish live content by itself; Hostinger remains responsible for preview and publication so its managed backend, workflows, and analytics stay connected.

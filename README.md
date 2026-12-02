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

# Sector 09 API — foundation

This Worker is intentionally limited to a health-check endpoint for the first deployment. It does **not** issue tickets, create Wallet passes, authenticate staff, or redeem QR codes yet.

## Architecture

- Public website remains on GitHub Pages: `https://sector09studios.com`
- API custom domain: `https://api.sector09studios.com`
- Worker entry point: `worker/src/index.js`
- Future database: Cloudflare D1 (`sector09-database`)

The Worker only accepts browser origins from the apex and `www` website domains. CORS is not authentication; all future privileged routes must enforce server-side authentication and authorization.

## Local development

From this directory:

```bash
npm install
npm run dev
```

Open `http://localhost:8787/health`. Expected response includes `"ok":true`.

## Cloudflare setup and first deployment

1. Have the eligible adult responsible for the Cloudflare account sign in at https://dash.cloudflare.com/.
2. Confirm `sector09studios.com` is added to the same Cloudflare account and its DNS setup is active. Do not replace or delete the existing GitHub Pages apex/`www` records.
3. Install a current Node.js LTS release and authenticate Wrangler: `npx wrangler login`.
4. From this `worker/` directory, run `npm install`.
5. Run `npm run dev` and test `/health` locally.
6. Deploy with `npm run deploy`. Wrangler will configure the `api.sector09studios.com` custom domain from `wrangler.toml`; follow any Cloudflare dashboard prompts if domain activation is required.
7. Verify `https://api.sector09studios.com/health` returns JSON with `ok: true`.

If the domain is not yet active on the Cloudflare account, stop before changing DNS. The existing website must remain online. Cloudflare account and DNS state cannot be verified from this repository.

## Security boundaries

- No secrets, private keys, Apple certificates, or API credentials belong in this repository.
- The health endpoint contains no personal data.
- CORS only controls browser access; it does not protect an API from direct requests.
- Before ticket or membership routes are added, implement authentication, role checks, request validation, rate limiting, secure token generation, and atomic single-use check-in logic.
- Keep the Worker deployment separate from the GitHub Pages workflow. The existing `.github/workflows/deploy.yml` is unchanged.

# Sector 09 API

The Worker serves public read-only API routes and connects to Cloudflare D1. Ticket purchasing, member authentication, staff administration, Wallet passes, and QR redemption are not implemented yet.

## Architecture

- Public website: `https://sector09studios.com` (Eleventy on GitHub Pages)
- API: `https://api.sector09studios.com` (Cloudflare Worker)
- Worker entry point: `worker/src/index.js`
- D1 database: `sector09-database`

Current public endpoints:

- `GET /health` — service health check.
- `GET /departments` — active departments from D1.
- `GET /members` — active, public member profiles with department assignments and public credits.

The Worker permits browser origins from the apex and `www` website domains. CORS is not authentication; future privileged routes must enforce server-side authentication and authorization.

## Local development

From this directory:

```bash
npm install
npm run dev
```

Open `http://localhost:8787/health`, `/departments`, or `/members`.

## Cloudflare deployment

1. Confirm the `sector09studios.com` zone is active in the Cloudflare account.
2. Authenticate Wrangler with `npx wrangler login`.
3. Install dependencies with `npm install`.
4. Preview with `npx wrangler deploy --dry-run`.
5. Deploy with `npm run deploy`.
6. Verify the live health, departments, and members endpoints.

Do not change the apex or `www` GitHub Pages DNS records when working on the API subdomain.

## GitHub-to-D1 member synchronization

The Markdown profiles in `src/members/` are the source of truth for member content. A separate GitHub Actions workflow synchronizes only profiles explicitly marked with `apiStatus: published` in YAML front matter. Missing or other values are treated as drafts. Draft profiles are skipped; records previously managed by this GitHub sync that are no longer published are made inactive/private in D1 rather than deleted.

**Safety boundary:** D1 members carry a `sync_source` value. The automatic unpublish step changes only rows with `sync_source = 'github'`; manually managed D1 member records are not changed by the GitHub workflow. Existing rows default to `manual`.

The workflow is triggered by changes to member Markdown files or the department source data on `main`, and can also be run manually. It does not deploy the Worker or alter the Eleventy design.

### Required GitHub Actions settings

In repository Settings → Secrets and variables → Actions, create:

- Secret `CLOUDFLARE_API_TOKEN`: a Cloudflare API token with only Account → D1 → Edit permission, scoped to the Sector 09 Cloudflare account.
- Variable `CLOUDFLARE_ACCOUNT_ID`: the account ID for the Sector 09 Cloudflare account.
- Variable `CLOUDFLARE_D1_DATABASE_ID`: the ID of `sector09-database`.

Never commit the API token or put it in a Markdown file, workflow file, Worker source, or `.dev.vars`.

The sync script uses Cloudflare's D1 REST API with parameterized statements. The workflow runs its validation and unit tests before applying changes.

### Local validation

The sync script requires Python 3.12+ and PyYAML:

```bash
python -m pip install PyYAML==6.0.3
python -m unittest discover -s worker/scripts -p 'test_*.py' -v
python worker/scripts/sync_members.py --dry-run
```

To actually sync from a trusted local environment, set the three environment variables securely and run `python worker/scripts/sync_members.py --apply`. Do not paste tokens into terminal commands or chat history.

## Private member administration

A separate Worker in `admin/` serves `https://admin.sector09studios.com`. It is designed to sit behind Cloudflare Access and independently verifies the Access JWT issuer, application audience, signature and administrator email allowlist. It uses a GitHub fine-grained token stored as a Worker secret to create a branch and pull request for each proposed member change.

The admin dashboard does not write directly to D1 or merge to `main`. The Markdown member files remain the source of truth. Website visibility is controlled by `siteStatus`; public API synchronization is controlled independently by `apiStatus`. New template profiles default to draft on both outputs. Legacy member files without `siteStatus` retain their existing static-site visibility until explicitly changed.

See `admin/README.md` for deployment, Cloudflare Access, GitHub token permissions and the review workflow. The public API Worker described above is unchanged by the private admin deployment.

## Security boundaries

- No secrets, private keys, Apple certificates, or API credentials belong in this repository.
- Public endpoints must expose only fields intended for publication.
- CORS only controls browser access; it does not protect an API from direct requests.
- Before ticket or membership administration routes are added, implement authentication, role checks, request validation, rate limiting, secure token generation, and atomic single-use check-in logic.
- The existing GitHub Pages deployment workflow remains separate from the Cloudflare Worker and D1 synchronization workflows.

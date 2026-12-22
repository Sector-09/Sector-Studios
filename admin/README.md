# Sector 09 Member Admin

A separate private administration application for reviewing and proposing edits to the collective's Markdown member profiles.

- Admin URL after deployment: `https://admin.sector09studios.com`
- Worker: `sector09-admin`
- Source of truth: `src/members/*.md` in this repository
- Review mechanism: a new GitHub branch and pull request for each submitted profile change

The admin app is separate from the public website and the public `sector09-api` Worker. It does not write directly to D1 or merge changes to `main`.

## What it does

- Lists readable member Markdown profiles from the repository.
- Reports profile files that cannot be parsed without modifying them.
- Creates new profiles or proposes edits to existing ones.
- Edits public name, role, description, biography, portrait path and alt text, location, links, departments, display order and selected credits.
- Controls website visibility with `siteStatus` and public API synchronization with `apiStatus`.
- Creates a branch and pull request; an administrator reviews and merges the proposal.
- The existing GitHub Actions workflows build the website and sync published API profiles after merge.

New profiles default to `siteStatus: draft` and `apiStatus: draft`. Both can be published independently. Draft profiles are excluded from Eleventy collections and their individual profile permalink is set to `false`, so no public detail page is generated. Existing legacy profiles with no `siteStatus` keep their current website visibility and route until explicitly changed. In particular, the unfinished `src/members/myavasquez.md` file is not edited or rewritten by this admin feature.

## Security model

1. Cloudflare Access protects the entire `admin.sector09studios.com` hostname.
2. The Worker independently validates the signed `Cf-Access-Jwt-Assertion` token against the configured Access team issuer and application audience.
3. The Worker checks the verified email against the `ADMIN_EMAILS` allowlist.
4. The GitHub fine-grained token is stored only as a Cloudflare Worker secret named `GITHUB_TOKEN`.
5. The GitHub token should be limited to this repository with:
   - Contents: Read and write
   - Pull requests: Read and write
   - Metadata: Read (GitHub requires this repository permission)
6. Requests that change a profile must be same-origin JSON POST requests. The Worker enforces a request-size limit.

The Worker manually verifies the Access JWT because Cloudflare's Static Assets router does not pass the `ctx.access` object into the user Worker. It validates the assertion header instead, following Cloudflare's documented JWT verification pattern. Never remove this verification or expose the GitHub token to browser JavaScript.

## Cloudflare setup and deployment

Do not deploy this app publicly before the Access application and administrator policy are ready. The Worker is fail-closed: without all required secrets it returns an unavailable response rather than serving the dashboard.

### 1. Create a GitHub fine-grained personal access token

In GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens:

- Resource owner: `Sector-09`
- Repository access: Only select `Sector-09/Sector-Studios`
- Repository permissions:
  - Contents: Read and write
  - Pull requests: Read and write
  - Metadata: Read
- Choose an expiry and keep the token private.

Do not commit it, paste it into chat, or put it in a source file.

### 2. Prepare the local admin folder

Download the `feature/member-admin-dashboard` branch archive from GitHub and copy its `admin` folder into the local `Sector-Studios` project directory. Do not replace the whole project with an old local copy.

Open PowerShell in the `admin` folder:

```powershell
npm.cmd install
npx.cmd wrangler login
```

### 3. Store the GitHub token and deploy the fail-closed Worker

Still inside `admin`, store the fine-grained token:

```powershell
npx.cmd wrangler secret put GITHUB_TOKEN
```

Wrangler prompts for the value. Enter it at the prompt rather than placing it in the command itself.

Deploy the Worker to create the custom domain and its DNS record:

```powershell
npx.cmd wrangler deploy
```

At this point the dashboard remains unavailable because the Access settings have not yet been configured. The Worker fails closed and does not serve the admin interface.

### 4. Create the Cloudflare Access application

In Cloudflare Zero Trust:

1. Go to Access controls → Applications.
2. Create an application and choose **Self-hosted**.
3. Add the public hostname `admin.sector09studios.com`.
4. Create an **Allow** policy for only the administrator email addresses.
5. Select the identity provider you intend to use (for example, the configured one-time PIN email provider or your connected identity provider).
6. Save the application.
7. Open the application's Additional settings and copy its Application Audience (AUD) tag.
8. In Zero Trust settings, find the team domain shown for your account.

### 5. Finish the Worker authentication settings

Back in PowerShell, still inside `admin`, set the remaining three secrets:

```powershell
npx.cmd wrangler secret put TEAM_DOMAIN
npx.cmd wrangler secret put POLICY_AUD
npx.cmd wrangler secret put ADMIN_EMAILS
```

Values:
- `TEAM_DOMAIN`: your Cloudflare Zero Trust team domain, such as `https://your-team.cloudflareaccess.com`.
- `POLICY_AUD`: the Application Audience (AUD) tag for the Access application you just created.
- `ADMIN_EMAILS`: comma-separated email addresses allowed to administer Sector 09. Every address must also be allowed by the Cloudflare Access policy.

Deploy once more after configuring the secrets:

```powershell
npx.cmd wrangler deploy
```

The Worker applies its own issuer, audience, signature and email-allowlist checks as a second layer. If the Access application is deleted and recreated, obtain the new AUD tag and update the `POLICY_AUD` secret.

## Member editing workflow

1. Sign in to Cloudflare Access at `admin.sector09studios.com`.
2. Select a member or create a new member.
3. Complete the fields and select website/API publication status.
4. Submit the form. The dashboard creates a new GitHub branch and pull request.
5. Review the diff in GitHub. Confirm that the portrait asset exists, that the member approved the information and image, and that department/credit details are correct.
6. Merge only after review. The existing site build and member sync workflows run from `main`.
7. Check both the public website and `https://api.sector09studios.com/members` when their respective publication settings are enabled.

The dashboard does not upload portrait files yet. Upload an approved portrait to `src/assets/images/members/` in the same pull request (or a companion pull request) and set the matching site-relative path in the profile.

## Current limits

- No invitation links, member login, password management or member self-service.
- No direct editing or deletion of Mya's unfinished profile.
- No portrait upload control.
- No direct D1 writes from the dashboard.
- No automatic pull request merging.
- No ticketing, payments, staff check-in or Apple Wallet features.

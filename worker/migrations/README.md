# Database migrations

D1 is deliberately not bound until the database is created in the correct Cloudflare account. The first schema migration will be added after the Worker is deployed and its D1 binding is configured. This avoids committing an unverified database ID or creating a misleading impression that ticket storage is already live.

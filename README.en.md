# SiteMove — verified WordPress migration with rollback

[Русский](README.md) · [Interactive lab](https://s1lmn.github.io/sitemove/) · [Example client report (RU)](docs/reports/client-example.html) · [GitHub Actions](https://github.com/s1lmn/sitemove/actions)

A site can appear healthy after a move while missing media, authors or links hidden in serialized fields. SiteMove is a reproducible workshop for taking a verified backup, transferring a WordPress site to a separate environment, proving the outcome, and restoring the original destination on failure.

This is a self-directed demonstration based on synthetic data. The public browser version hashes sample bytes and demonstrates the control flow; it does not connect to WordPress, Docker or accounts. The end-to-end WordPress workflow uses two actual Docker Compose stacks locally and in its dedicated CI job.

- Separate WordPress, MariaDB and Nginx stacks, with a localhost-only test certificate and two reserved test domains.
- Logical SQL dump and `wp-content` backup with pre-extraction path/type validation and SHA-256 checksum verification.
- Destination configuration provided by Compose. WP-CLI dry run plus serialization-aware URL replacement, preserving GUIDs.
- Verification of pages, users/roles, attached bytes and serialized settings, plus front-page, REST and file checks through HTTPS.
- Pre-migration snapshot, automatic rollback for failed migration gates, a deliberate failure drill, and explicit restore commands.

```bash
./scripts/lab up
./scripts/lab check
./scripts/lab drill  # status 20 means gate refused and prior target was verified
./scripts/lab migrate
./scripts/lab rollback
./scripts/lab down
```

Requires local Docker with Compose v2, Bash 4+, Python 3, OpenSSL 1.1.1+ and curl. Run `./scripts/acceptance` in a fresh lab to exercise the full scenario. For the browser and archive-validator tests run `npm ci && npm test`, then `npx playwright install chromium && npm run test:e2e`.

See the [verification record](docs/verification.md) and [operating guide (RU)](docs/runbook.md). This is not a production DNS, certificate issuance, email, commerce, HA or disaster-recovery claim.

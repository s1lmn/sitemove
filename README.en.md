# SiteMove — verified WordPress migration with rollback

[Interactive lab (RU)](https://s1lmn.github.io/sitemove/) · [Verified migration run](https://github.com/s1lmn/sitemove/actions/runs/50149538889) · [Example report (RU)](https://s1lmn.github.io/sitemove/reports/client-example.html) · [Русский](README.md)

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

## Verified results

The [Docker integration run](https://github.com/s1lmn/sitemove/actions/runs/50149538889) booted two independent WordPress sites, verified automatic rollback after an injected failure, and passed normal migration, manual rollback, recovery and restart checks. It matched **5 WordPress records, 2 users and the SHA-256 of 1 media file**. The home page, REST API and media download responded through HTTPS using a test certificate.

The [separate browser run](https://github.com/s1lmn/sitemove/actions/runs/50149538865) passed 8 archive tests and 8 Chromium tests across desktop and emulated mobile. The public demo shows its own fixture checks, not the Docker run. See the [verification record](docs/verification.md) and [operating guide (RU)](docs/runbook.md). Production DNS, public certificate issuance, email, commerce and recovery-time guarantees were out of scope.

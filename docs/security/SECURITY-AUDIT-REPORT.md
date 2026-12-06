# Security Audit Report

## Executive summary

This was a read-only, source-based review of the current workspace. It was not a penetration test, production configuration check, or certification. Two medium-severity risks were identified:

1. The frontend auth helper previously could attach API bearer credentials to absolute external media URLs; a source fix is now covered by local tests.
2. Existing Google Sheets rows may still contain plaintext passwords until the protected migration is run to completion.

The Apps Script password remediation is implemented in source and covered by local mock tests. It has not been deployed, and no live Sheet was migrated. The external-media token issue has a source fix with local regression tests; live external-media behavior remains unverified.

## Architecture and attack surface

- **Frontend:** React/Vite browser client; API access tokens are used by the shared fetch helper. Quiz playback may use absolute media URLs.
- **Backend:** Express/Prisma API with PostgreSQL; server-side authorization and media entitlements are part of the application boundary.
- **Mobile:** Capacitor client and a Google Apps Script web app backed by Google Sheets. Public login/registration endpoints coexist with admin-key-protected actions.
- **Deployment:** Repository documentation describes Docker/Nginx deployment. Live TLS, firewall, proxy, storage, and production settings were not inspected.
- **Media:** Some assets are intentionally public; private course media requires server-side entitlement checks. A user screenshot showed a public-cache response, but that alone does not establish whether the displayed asset is meant to be public.

## Findings

| ID | Severity | Status | Summary |
|---|---|---|---|
| SEC-WEB-001 | MEDIUM | Source fix tested locally | Authenticated fetches no longer forward the API bearer token or credentials to an external media origin. |
| SEC-MOB-001 | MEDIUM | Code remediation ready; data migration pending | Legacy Sheet rows can retain plaintext passwords until an authorized migration or successful login clears them. |

Detailed evidence and remediation are recorded in [VULNERABILITIES.md](./VULNERABILITIES.md), with prioritized actions in [REMEDIATION-PLAN.md](./REMEDIATION-PLAN.md).

## Validation and limitations

- `node --test Mobile/apps-script/tests/security.test.cjs` — 7 passed using local mocks.
- No request was made to the external media host shown in the screenshot.
- No production endpoint, Google Sheet, database, or real credential was accessed or changed.
- Apps Script runtime, quotas, deployment settings, and external-host CORS behavior remain unverified.

See [SECURITY-TEST-RESULTS.md](./SECURITY-TEST-RESULTS.md) and [DEPLOYMENT-SECURITY.md](./DEPLOYMENT-SECURITY.md).

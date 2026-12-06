# Threat Model

## Assets

- User access tokens, refresh cookies, account passwords, and profile data.
- Paid course videos and other entitlement-protected media.
- Public exam questions and intentionally public media.
- Google Sheets user rows, legacy passwords, admin key, and Apps Script web-app behavior.
- Database records, deployment secrets, and operational configuration.

## Trust boundaries

1. Browser/mobile client to backend API.
2. Browser to external media origin or CDN.
3. Backend to PostgreSQL, Redis, and private media storage.
4. Public caller to Apps Script web app.
5. Apps Script to owner-authorized Google Sheets.
6. CI/deployment system to production infrastructure.

## Threat actors and scenarios

- An unauthenticated caller attempts login guessing or registration abuse.
- A user or injected frontend request causes API credentials to be sent to an external media host.
- A person with read access to the Sheet retrieves unmigrated plaintext passwords.
- An unentitled or cross-account user requests private media.
- A deployment or storage misconfiguration exposes secrets or private media.
- A signed playback URL is copied from DevTools or logs; a copied playback cookie can also be replayed until it expires.

## Current controls and gaps

- Backend has application authentication and server-side authorization patterns; no live configuration was inspected.
- Apps Script hashes new registration, reset, and bulk-add passwords in the current worktree; legacy data migration is not complete until explicitly run.
- Frontend auth-fetch origin/path restriction is implemented in source with local regression tests; real external media behavior is not verified.
- Public question media and private course media must remain separately classified.
- Question video grants now return token-free API paths with an asset-scoped, short-lived HttpOnly cookie. The backend checks that cookie for MP4, HLS playlists, segments, and keys. A stolen cookie or already delivered media bytes remain a residual risk; production rollout is blocked by Render's private-repository credential.

## Out of scope

No production reconnaissance, external scanning, credential attacks, destructive tests, data export, or infrastructure probing was performed.

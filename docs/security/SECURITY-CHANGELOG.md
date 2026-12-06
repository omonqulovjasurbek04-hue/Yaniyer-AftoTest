# Security Changelog

## Current workspace changes

- Apps Script stores registration, admin-reset, and bulk-add passwords as PBKDF2-HMAC-SHA256 hashes.
- Added an authenticated one-row-per-call migration action for legacy plaintext Sheet rows.
- Admin responses omit passwords, hashes, throttle state, and the admin key.
- Added local regression tests for hashing, migration, bulk creation, redaction, and lockout.
- Updated the Mobile README and security test/gap documentation.

## Deployment status

These are workspace changes only. No Apps Script deployment, live Sheet migration, production API test, or external-host request was performed.

# Remediation Plan

## Priority 1 — SEC-MOB-001: legacy Sheet passwords

### Source changes ready

- Hash registrations, admin password resets, and bulk-added accounts using PBKDF2-HMAC-SHA256.
- Upgrade a legacy password after successful login.
- Provide the admin-key-protected `admin_migratePasswords` action, which hashes one legacy row per call and returns `remaining`.
- Exclude password values, password hashes, throttle state, and `adminKey` from admin responses.

### Required operational steps

1. Deploy only to an authorized staging Apps Script project.
2. Measure login, registration, password reset, bulk-add, and migration latency and quota usage.
3. Call `admin_migratePasswords` repeatedly using POST until `remaining` is zero.
4. Verify no plaintext password cells remain.
5. Request explicit approval before applying the migration or deployment to production.

No live deployment or Sheet mutation has been performed.

## Priority 2 — SEC-WEB-001: external media credential forwarding

1. Restrict the shared auth fetch helper to the configured API origin.
2. Do not send API bearer tokens or cookies with public external media requests.
3. Add mocked-fetch tests verifying same-origin requests retain required auth and external requests do not receive credentials.
4. Run the focused frontend test/build commands.
5. Confirm the external media asset is intended to be public before changing its delivery configuration.

Implemented in source on 2026-12-06. `Frontend/src/lib/authFetch.js` restricts credentials to the configured API origin/path; external requests omit them. `Frontend/tests/authFetch.test.js` covers API and external/lookalike URLs. Frontend build and 9 focused tests passed. Live external-media behavior remains unverified.

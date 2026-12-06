# Security Test Results

## Apps Script password hardening

Command:

```text
node --test Mobile/apps-script/tests/security.test.cjs
```

Result: **7 passed, 0 failed**.

Coverage includes:

- PBKDF2-HMAC-SHA256 output agreement with Node's standard implementation.
- Correct, incorrect, and malformed password-hash verification.
- Legacy login migration and plaintext clearing.
- Hash-only bulk account creation.
- One-row-per-call admin migration and remaining-row reporting.
- Admin response redaction.
- Temporary account throttling.

These are local tests with mocked `Utilities` and Sheets APIs. They do not prove Apps Script production performance, quotas, deployment configuration, or completion of a real Sheet migration.

## External media credential forwarding

`node --test tests/authFetch.test.js tests/videoQuality.test.js tests/videoDownload.test.js` from `Frontend/`: 9 passed. Mocked fetch verifies API requests keep bearer/cookies and external or lookalike URLs omit both. `npm run build` passed. No real request was made to the external media host.

## Safety limits observed

- No production endpoints were contacted.
- No external media host was scanned or queried.
- No database, Google Sheet, credential, or real user account was modified.

# Vulnerabilities

## SEC-WEB-001 — API bearer credentials can be sent to an external media origin

- **Severity:** MEDIUM
- **Confidence:** 8/10
- **Original evidence:** `Frontend/src/lib/api.js` previously attached bearer credentials to any URL. `Frontend/src/lib/questions.js` supports an external video fallback.
- **Cause before fix:** `fetchWithAuth` added the bearer token and included credentials without restricting the request origin.
- **Impact:** If the external origin accepts the credentialed request/preflight, it receives the user's API bearer token. Actual receipt was not dynamically tested.
- **Safe validation:** Static call-path inspection only. No request was made to the external origin.
- **Fix:** `Frontend/src/lib/authFetch.js` adds credentials only for the configured API origin and path; external media requests omit them. `Frontend/tests/authFetch.test.js` covers API, external, and lookalike URLs.
- **Status:** Source fix complete (2026-12-06): `fetchWithAuth` now restricts API credentials to the configured origin and path; external requests omit credentials and Authorization. Local mocked-fetch tests pass. Live external-media behavior has not been exercised.

## SEC-MOB-001 — Legacy plaintext passwords remain in Google Sheets until migrated

- **Severity:** MEDIUM
- **Confidence:** 9/10
- **Evidence:** `Mobile/apps-script/Code.gs:155-182, 285, 334, 351`.
- **Cause:** Legacy login supports plaintext rows for compatibility. Successful login upgrades a row; the authenticated `admin_migratePasswords` action hashes at most one plaintext password per call and reports the remaining count.
- **Impact:** Anyone with read access to the Sheet can read passwords that have not yet been migrated. Reused passwords may expose other accounts.
- **Safe validation:** Local Node tests use mocked Apps Script Utilities and Sheets. No real Sheet was read or changed.
- **Remediation:** New registrations, admin resets, and bulk additions store PBKDF2-HMAC-SHA256 hashes. After deploying to an authorized staging environment, repeatedly call the protected migration action until `remaining` is zero, verify the Sheet, then separately decide whether to remove plaintext compatibility.
- **Status:** Source remediation is ready; actual data migration is pending explicit approval and staging verification.

## General boundary

The screenshot's `200` response, `Cache-Control: public`, and `Access-Control-Allow-Origin: *` are evidence about one observed response, not proof that all media is public or private. Confirm the intended content classification and origin policy in an approved staging environment before changing media access behavior.

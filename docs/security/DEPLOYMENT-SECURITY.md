# Deployment Security

## Before any release

- Run unit tests, type checks, and production builds using the repository's existing commands.
- Keep secrets in approved secret stores and out of frontend bundles, URLs, logs, and reports.
- Confirm HTTPS, cookie attributes, security headers, proxy trust, CORS, and private database/storage network boundaries in staging.
- Ensure public question content is not confused with private course media.
- Verify that external media requests do not receive API bearer tokens or cookies.

## Apps Script rollout

- Do not deploy the current Apps Script changes directly to production without a staging latency/quota test.
- Hashing uses 600,000 iterations and Apps Script requests are serialized with a global ScriptLock.
- Use an authorized staging Sheet first. The protected `admin_migratePasswords` action processes at most one password per call.
- Continue until its `remaining` count is zero, then verify the data and login behavior.
- Production deployment and live Sheet migration require explicit owner approval.

## Audit limitations

Live TLS, firewall, proxy, Google Apps Script deployment settings, CDN policy, storage ACLs, and database exposure were not checked.

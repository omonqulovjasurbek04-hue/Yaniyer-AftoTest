# Risk Register

| ID | Severity | Likelihood | Impact | Owner / boundary | Status | Next action |
|---|---|---|---|---|---|---|
| SEC-WEB-001 | MEDIUM | Possible | API token exposure to external media host; session impersonation until token expiry | Frontend API helper and media URL configuration | Open | Restrict auth headers/cookies to API origin and add regression tests |
| SEC-MOB-001 | MEDIUM | Confirmed for unmigrated rows | Sheet readers can recover legacy user passwords | Apps Script and Google Sheets access | Code ready; data pending | Stage deployment; run migration until `remaining` is zero |
| OPS-001 | INFO | Unknown | Slow password hashing may cause lock contention or quota/runtime issues | Google Apps Script runtime | Unverified | Benchmark single and bulk operations in staging |
| MEDIA-001 | INFO | Unknown | Screenshot shows one public-cache video response; intended visibility is not established | Media origin/CDN policy | Unverified | Confirm asset classification and cache policy in authorized staging |

No likelihood or impact rating above is based on live exploitation. No external host or production system was tested.

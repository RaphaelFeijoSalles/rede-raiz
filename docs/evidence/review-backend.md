# Backend review — Rede Raiz

Verdict: **passes the requested academic/local SQLite scope; no release-blocking backend finding**. Code quality is appropriate for this scope, with one low-severity error-handling improvement below. Review only; no application changes or commits were made.

Reviewed the full backend change and current `backend/app` implementation, migration, seed, README, tests, and `docs/API_CONTRACT.md`. Existing evidence supplied by the parent is 11 passing pytest tests including competing accepts/confirmations. I did not rerun that suite. One isolated standard-library check confirmed the malformed-CSRF edge case below.

## Spec compliance

- FastAPI and SQLAlchemy persist accounts, hashed sessions, products, proposals, messages, reports, and reviews; Alembic explicitly creates the schema. Seed is opt-in and refused for production or an already populated user table.
- Passwords use Argon2id; session cookies are HttpOnly/SameSite=Lax, Secure in production; only the session-token digest is stored. Authenticated writes enforce CSRF; mutation requests also enforce origin/fetch-site and body-size/content-type rules. Public profile serializers omit phone numbers.
- Ownership and proposal-participant authorization are enforced before editing listings or accessing negotiations/messages. Meeting data remains inside participant-only proposal responses. Prices are strict positive integer cents for sales and quote amounts are server-derived snapshots.
- Accepting reserves the listing; confirmations require both distinct participant roles. Cancellation is blocked after either confirmation. Loans require future return dates on input and use a separate request plus double-confirmed return flow. Active agreements block listing edits/archival. SQLite write locking occurs before transition reads; competing transactions are covered by the supplied tests.
- Closing/reopening is per participant and preserves history. Reviews are restricted to completed/returned agreements and unique per author/proposal. Reports persist without automatically blocking listings. Delivery is explicitly simulated and there is no payment or money-transfer integration.

## Findings

### P3 — malformed non-ASCII CSRF header produces an unhandled 500

Location: `backend/app/security.py:73–75`.

`secrets.compare_digest(csrf, session.csrf_token)` operates on strings. Python raises `TypeError` for a non-ASCII string, so an authenticated request carrying a header such as raw Latin-1 `X-CSRF-Token: é` produces an internal server error instead of the intended 403 `{detail: string}` response. Header values are decoded by the ASGI stack, so this is reachable with a manually constructed HTTP request. I confirmed the underlying exception with `secrets.compare_digest('é', 'valid-ascii-token')`.

Action: require an ASCII token of the expected bounded length before comparison, or compare appropriately encoded bytes, and return the existing 403 for all malformed tokens. Add one focused malformed-header regression case when making that fix. This does **not** bypass authorization and is not a blocker for the supported local demonstration.

### Documentation note — cancellation caveat omitted from the API contract

Location: `docs/API_CONTRACT.md:12` (proposal rules).

The short contract says cancellation is available in `enviada/aceita`, but omits the additional “before the first confirmation” condition. Implementation (`backend/app/services.py:118–124`) and the backend README correctly express that condition. Add it to the contract so future clients do not offer a cancellation action after one party confirms. Non-blocking documentation issue.

## Scope limits, not findings

The documented in-memory single-process limiter, basic moderation, simulated distances/shipping, no SMS/password recovery/admin moderation dashboard, and SQLite operational responsibilities are explicit academic limitations. They are not regressions or release blockers within the requested scope. No cross-database concurrency guarantee is inferred: `write_lock` intentionally protects the tested SQLite platform only.

## Final scoped re-review

**Approved: both original findings are resolved; no outstanding backend release blocker.** Inspected only the requested fixes and related date fixture changes; no tests or broader scan were run during this re-review.

- `backend/app/security.py:74` now short-circuits non-ASCII or overlong CSRF input before `compare_digest`, returning the existing 403. This resolves the identified exception without weakening token comparison. The focused raw-header regression in `backend/tests/test_api.py` covers the actual request path and checks the error message.
- `docs/API_CONTRACT.md:12` now explicitly restricts cancellation to before the first confirmation. The additional contract text records positive sale prices, future loan dates, and CEP requirements.
- Seed and loan-test dates now derive from `date.today() + timedelta(...)`, so those fixtures remain future-dated rather than expiring in January 2027.

The parent reports that the malformed-header regression first failed against the old implementation and all 12 backend tests now pass. This is supplied execution evidence, not a test run performed by this reviewer.

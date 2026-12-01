# Frontend integration review

Verdict: changes requested for the concrete session and form lifecycle defects below. The implementation otherwise has the requested functional shape: React Router routes, cookie/CSRF API integration, persistent announcements/proposals/messages/reviews, explicit simulation labels, server-derived delivery totals, two-party completion and loan return actions. No fake success path was found in the proposal state transitions. The original green/cream palette, rounded product cards, local photo references and community voice are retained in source. Pixel-level identity and responsive behavior should be judged from the actual screenshots/E2E already being produced; I did not rerun those tests.

Reviewed the supplied integrated diff, current frontend source, API contract and the relevant backend response/authorization implementation. Findings are source-based; no code changes and no test reruns were made.

## Required fixes

### P1 — A stale auth refresh can undo login or restore a logged-out user

Location: `frontend/src/shared.tsx:22–54`.

`refresh()` always writes its eventual `/auth/me` result and CSRF token, with no generation/abort guard. The public login form remains usable during the initial refresh. If an anonymous `/auth/me` response is delayed until after login succeeds, it replaces the newly logged-in user with `null` and clears the CSRF token. A delayed authenticated refresh can similarly commit after logout/session-ended, restoring a user in the header after the server session has been invalidated. StrictMode also starts two initial refreshes without invalidating the first one.

Fix: maintain a refresh/request generation, invalidate it on login, logout and session-ended, and guard success, failure and finally against obsolete generations. Set loading false when login establishes an authoritative session. Effect cleanup must invalidate the associated initial refresh. This is about client state correctness; the server still enforces authorization.

### P2 — Editing an announcement then choosing Anunciar reuses its fields for a new post

Location: `frontend/src/pages/Catalog.tsx:459–478`, and the `/anunciar` / `/anuncios/:id/editar` route elements in `frontend/src/App.tsx`.

Both routes render the same `Protected > ProductForm` component type, so React can preserve its state and uncontrolled inputs while navigating directly between them. The header/mobile Anunciar link provides this path. `ProductForm` only does work when `id` is truthy; on edit → new, previous `data`, mode, image and `defaultValue` inputs remain. The page now says create, but can publish a duplicate of the edited item. A pending edit fetch can also fill the new form after navigation.

Fix: give the form a route identity key (`id` vs `new`) or fully reset its state/inputs and cancel stale fetch results when identity changes. A keyed route wrapper is the simplest reliable way to reset uncontrolled inputs.

### P2 — Saving profile data unmounts the form before its success feedback

Location: `frontend/src/pages/Account.tsx:191–198`, `frontend/src/shared.tsx:22–32,62–67`.

After PATCH succeeds, `Profile.save()` calls `a.refresh()`. This sets global auth loading true, causing `Protected` to replace the entire Profile with Loading. The previous Profile instance is unmounted; when refresh resolves, a fresh instance mounts, so the subsequent `setNotice("Dados atualizados.")` targets the old instance and the success feedback is lost. This also unnecessarily destroys all form state during a background session refresh.

Fix: keep already-authenticated background refreshes from setting the initial blocking loading state, or update the authenticated user directly from the PATCH response. Preserve explicit error reporting for any refresh failure.

## Smaller actionable quality findings

### P2 — Review history errors are silently swallowed

Location: `frontend/src/pages/Negotiations.tsx:602–605,625–661`.

`ReviewForm` discards `useLoad`'s `loading` and `error`, so a failed GET reviews is presented as an empty history and a usable review form, with no retry. On revisiting an already-reviewed agreement, the existing review is shown but the same user is offered another review form; only a failed POST reveals that they already reviewed it. The backend already returns `author_id`, though the frontend Review type omits it.

Fix: render loading/error/retry for review history, add `author_id` to Review, and show the persisted already-reviewed state when the current author has a review. Retain the backend uniqueness check.

### P3 — Participant and confirmation labels are wrong for non-Maria users and some modes

Location: `frontend/src/pages/Negotiations.tsx:456–472`.

The buyer confirmation row is hardcoded as `Maria / interessado`, even for every other registered user. The seller's sale/loan/donation action also says `Confirmar que recebi o produto`, although they are the person handing it over.

Fix: use the actual participant names and role/mode-appropriate delivery wording, e.g. buyer receives, seller delivers, and exchange parties receive their counterpart's item. The underlying two-party flags are wired correctly.

## Scope notes

- `useLoad` deliberately rejects obsolete load responses; that behavior is correct and was not treated as a bug.
- Message refresh is explicitly manual and persisted by the API, so absence of polling was not treated as a defect.
- Server enforcement of ownership, proposal roles, duplicate reviews and first-confirmation cancellation restrictions was checked against the rendered actions.
- Pending image replacement and documented production limitations are outside this review's findings.

## Scoped re-review after corrections

Verdict: approved for the reviewed corrections. No concrete unfixed defect was found within this scope. This supersedes the earlier changes-requested verdict for the findings above.

Verified in current source:

- Auth refresh captures a monotonically increasing epoch and checks it before committing user/CSRF, error or loading state. Login, logout, session-ended and effect cleanup invalidate previous refreshes. Login also settles initial loading, and the settled guard keeps authenticated background refresh nonblocking.
- Both announcement editor routes now use `ProductEditorRoute`, which keys `ProductForm` by announcement ID or `new`. Changing edit/new identity remounts the form, resetting state and uncontrolled fields; an old fetch can only target the unmounted form instance.
- Profile's successful background refresh no longer triggers the Protected loading replacement, preserving the mounted form and its success feedback.
- Review includes `author_id`; ReviewForm now exposes loading/error/retry and uses the current author's persisted review to show the already-recorded state instead of a duplicate form.
- Buyer confirmation uses the actual participant name, and non-exchange seller confirmation says the product was delivered.
- All three Confirm buttons explicitly use `type="button"`, preventing opening, cancelling or confirming the archive dialog from submitting its enclosing announcement form.

No code changes or tests were run during this scoped re-review. The parent reports 18 passing actual desktop/mobile E2E checks, including delayed anonymous auth, profile feedback, new-form reset, exchange and loan return; that evidence was supplied by the parent and was not independently rerun here. The additional archive-dialog and accessibility run remains with the parent.

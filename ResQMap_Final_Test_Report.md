# ResQMap — final test report

**Executed on recovered Phase 6 source.** Backend application/migrations remained byte-identical to Phase 5; the Phase 6 HTTP journey test file is added. Final frontend-only fixes were made after the backend run; frontend contract tests were rerun afterward. No production database touched.

## Results

| Check | Result | Evidence |
|---|---|---|
| Full backend regression, including two HTTP journeys | PASS | 126 passed, 1 skipped, 0 failed; 48.27s |
| Backend migration compatibility | PASS (SQLite) | foundation and activation preservation tests included above |
| Frontend dependency-free tests | PASS | 6 passed, 0 failed |
| Local source check | PASS (limited static check) | 138 JS/JSX files; zero syntax or selected semantic errors |
| Registry ping | BLOCKED | EAI_AGAIN registry.npmjs.org |
| Production frontend build | BLOCKED | Vite not installed due to unavailable registry |
| Browser desktop/mobile integration | NOT TESTED | dependency blocker; no browser test run |
| MySQL 8 | SKIPPED / NOT TESTED | no PyMySQL/server available; opt-in foundation skipped |
| Exact pinned Python environment | NOT TESTED | installed versions differ from requirements |

## Actual backend command and output

From `backend/`, `python -m pytest -q -r s` (exit code 0). Total 127 test cases accounted for; includes the previous 124 tests plus 2 new HTTP-level workflow tests; the skipped MySQL foundation test is not included among passes.

```text
........................................................................ [ 56%]
..........................................s............                  [100%]
=========================== short test summary info ============================
SKIPPED [1] tests/test_foundation.py:48: Set RESQMAP_TEST_MYSQL=1 to run against a dedicated MySQL test database
126 passed, 1 skipped in 48.27s
```

Earlier separate HTTP test command: `python -m pytest tests/api/test_phase6_workflows.py -q` (previous execution).

```text
..                                                                       [100%]
2 passed in 2.35s
```

The test `test_guest_user_admin_journey` covers actual API responses and writes on isolated SQLite: categories, admin creates resource, guest searches/markers/nearby/details, two account registrations and logins, profile edit, forbidden role escalation and admin access, multipart hazard creation, image retrieval and unauthorized deletion, confirmation and duplicate vote rejection, My Reports, administrative verification, timeline, admin user list, resource availability, real dashboard/log counts, suspension/reactivation and logout. `test_browser_origin_and_session_rotation` checks CORS preflight and allowed origin, rejects an untrusted origin, and tests refresh rotation and a valid rotated access token. These are HTTP-level tests, not browser tests.

## Actual frontend command and output

From `frontend/`, `npm test` (exit code 0).

```text

> resqmap-frontend@0.1.0 test
> node --test tests/*.test.js

TAP version 13
# Subtest: normalizes naive server UTC dates without changing offsets or binary images
ok 1 - normalizes naive server UTC dates without changing offsets or binary images
  ---
  duration_ms: 3.442026
  type: 'test'
  ...
# Subtest: walks complete paginated responses without dropping filters or abort signal
ok 2 - walks complete paginated responses without dropping filters or abort signal
  ---
  duration_ms: 0.982866
  type: 'test'
  ...
# Subtest: empty pages and malformed responses are distinguished
ok 3 - empty pages and malformed responses are distinguished
  ---
  duration_ms: 0.621528
  type: 'test'
  ...
# Subtest: JSON hazard body uses only allowed fields and UTC timestamp
ok 4 - JSON hazard body uses only allowed fields and UTC timestamp
  ---
  duration_ms: 0.748983
  type: 'test'
  ...
# Subtest: multipart hazard body contains actual image and approved fields
ok 5 - multipart hazard body contains actual image and approved fields
  ---
  duration_ms: 24.322968
  type: 'test'
  ...
# Subtest: nearby distance is geographic and missing position is not zero distance
ok 6 - nearby distance is geographic and missing position is not zero distance
  ---
  duration_ms: 0.477063
  type: 'test'
  ...
1..6
# tests 6
# suites 0
# pass 6
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 128.118195
```

Static check: TypeScript compiler API in the environment examined 138 JS/JSX source files. `0 syntax issues, 0 selected semantic issues`. Checked unresolved identifiers, selected duplicate/export diagnostics and relative-import resolution. This is not a full typecheck (JavaScript project with external dependencies missing), bundler check or runtime execution.

## Actual build blocker

Node `v22.16.0`, npm `10.9.2`. Registry `https://registry.npmjs.org/`. Previous `npm ci` log showed repeated tarball download `EAI_AGAIN` errors and an npm exit-handler error. Fresh check `npm ping --fetch-retries=0 --fetch-timeout=5000` returned:

```text
npm notice PING https://registry.npmjs.org/
npm error code EAI_AGAIN
npm error syscall getaddrinfo
npm error errno EAI_AGAIN
npm error request to https://registry.npmjs.org/-/ping failed, reason: getaddrinfo EAI_AGAIN registry.npmjs.org
```

Actual production build command: `npm run build`:

```text
> resqmap-frontend@0.1.0 build
> vite build

sh: 1: vite: not found
```

No dependencies were removed or lockfile rewritten to force a build. Rerun `npm ci`, `npm test`, `npm run build`, `npm run dev` on a connected machine. No browser test was executed; no visual or responsive behavior claimed as passed. 

## Workflow matrix

| Workflow | HTTP-level evidence | Browser |
|---|---|---|
| Guest explores map | GET resource/hazard marker lists, categories, nearby and details passed | Not tested |
| User registration | Passed | Not tested |
| Login | Passed | Not tested |
| Emergency resource search | Passed | Not tested |
| Submit hazard | Passed | Not tested |
| Image upload and access | Passed | Not tested |
| Second user confirms/flags | Confirmation and duplicate flag rejection passed; dedicated verification tests cover flag submission | Not tested |
| My Reports | Passed | Not tested |
| Admin reviews report | Passed | Not tested |
| Admin changes status | Passed | Not tested |
| Admin manages users | Passed, including existing role/suspension tests | Not tested |
| Admin manages resources | Passed, including existing CRUD tests | Not tested |
| Dashboard and activity logs | Passed | Not tested |
| Logout | Passed | Not tested |

## Runtime details and limitations

Python 3.13.5; FastAPI 0.128.2; SQLAlchemy 2.0.50; Alembic 1.18.4; Pydantic 2.13.5; pydantic-settings 2.14.1; pytest 9.0.2; httpx 0.28.1; Pillow 12.3.0; PyMySQL absent. These are observed installed versions, not a confirmation of the project's exact requirements pins. MySQL 8 and concurrent administrative behavior under MySQL locks are pending. No load tests or security penetration tests performed.

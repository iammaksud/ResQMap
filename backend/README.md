# ResQMap backend — final source release

See the [final setup guide](../ResQMap_Final_Setup_Guide.md), [API documentation](../ResQMap_Final_API_Documentation.md), [test report](../ResQMap_Final_Test_Report.md) and [audit report](../ResQMap_Final_Audit_Report.md). All 126 executable backend tests passed using isolated SQLite; MySQL 8 was not tested. The frontend build is blocked by npm connectivity. The remaining README content records the earlier backend phases for reference; the final guide takes precedence.

---

# ResQMap Phase 4 — Hazard reporting and verification

Backend-only delivery; Phase 1–3 retained. No Phase 5 work. React source inspected, not modified or tested live.

## Windows PowerShell setup

Back up your database and backend. Extract the ZIP into the project root; preserve frontend and local .env. Provision MySQL 8 development database and user first.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Edit .env privately with DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET_KEY, FRONTEND_ORIGIN. Retain the existing JWT secret for existing sessions; if needed generate one with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. UPLOAD_DIR defaults to uploads outside app/; use persistent private writable storage, backed up with the database. Never expose it as a static directory.

```powershell
Remove-Item Env:RESQMAP_TEST_SQLITE -ErrorAction SilentlyContinue
Remove-Item Env:RESQMAP_TEST_MYSQL -ErrorAction SilentlyContinue
python -c "from app.database.session import engine; from sqlalchemy import text; c=engine.connect(); print(c.execute(text('SELECT DATABASE(), VERSION()')).one()); c.close()"
python -m alembic current
python -m alembic upgrade head
python -m alembic current
python -m app.main
```

Head remains 0003; no Phase 4 DDL. Empty databases run 0001–0003. Verify backup and database name before upgrading. Never stamp/reset to bypass migrations. MySQL DDL may auto-commit. Swagger http://127.0.0.1:8000/docs; health /api/health; readiness /api/ready. If needed create admin with `python -m scripts.create_admin` before launching.

## Windows PowerShell testing

```powershell
python -m pytest -q -r s
python -m pytest tests/api/test_hazards.py tests/api/test_hazard_images.py tests/api/test_verifications.py tests/api/test_admin_hazards.py tests/api/test_report_updates.py -v
python -m pytest tests/test_foundation.py -v
```

Default tests use separate temporary SQLite databases and temporary uploads. For optional MySQL 8 foundation test, provision an isolated schema ending in _test and supply its credentials privately. Never use production data.

```powershell
$env:DB_NAME = 'resqmap_phase4_test'
$env:RESQMAP_TEST_MYSQL = '1'
Remove-Item Env:RESQMAP_TEST_SQLITE -ErrorAction SilentlyContinue
python -m pytest tests/test_foundation.py::test_mysql_foundation -v
Remove-Item Env:RESQMAP_TEST_MYSQL
Remove-Item Env:DB_NAME
```

This opt-in test covers migration, seeds and readiness only; hazard fixtures remain SQLite. Also exercise hazard APIs and concurrent votes, moderation, images and rollbacks on isolated MySQL 8 before deployment. No PyMySQL or MySQL server/client available in this environment; pinned installation not verified.

## Phase 4 API contracts

- Public list/markers return items, total, page, page_size, total_pages. Public statuses pending, verified, flagged, under_review, outdated. Archived/removed details restricted to owner/admin. Mine includes closed reports; admin lists all approved-category reports.
- Filters: repeated hazard_category_id/status, search, has_flags, latitude/longitude, radius_km, page (1), page_size (50, max 200), sort_by (reported_at, last_updated_at, created_at, distance), sort_order (asc/desc). Nearby requires coordinates and radius, defaults nearest first; great-circle distances in km. Admin search includes reporter names; ID search supports #ID.
- Create JSON or multipart fields: hazard_category_id, description (20–1000 chars), latitude [-90,90], longitude [-180,180], reported_at (ISO 8601); optional single multipart image. Naive date means UTC; future beyond five minutes rejected. No custom title/address columns; display title derived from category. Do not send category_name or derived fields.
- PATCH accepts non-null permitted create fields; coordinates together. Only owner/admin can edit pending unvoted reports; otherwise append update if permitted. Timeline POST takes update_note (10–1000 chars).
- Vote POST takes verification_type (confirm or flag) and optional comment (255 chars). Confirm/flag shortcuts available. One immutable vote per user/report, no self-vote, no closed-report voting. Duplicate returns 409. Display reliability thresholds 2/5 never automatically promote status. Suspended users cannot submit/vote.
- Admin status PATCH takes status and optional reason (1000 chars). Aliases resolved→archived, rejected→removed, expired→outdated. Removal is terminal; DELETE is logical removal. Reasons retained in private audit history. Same-status verified allowed only for stale verified report refresh.
- Outdated listing includes outdated plus pending/verified with last_updated_at older than OUTDATED_AFTER_HOURS (72). No automatic deletion/status change.
- Images: multipart image field, JPEG/PNG/WebP, default 5 MiB and 5 images/report. Content decoded/re-encoded, metadata stripped, generated storage name. Guarded image_url API, authorized deletion returns 204. Use bearer access token on protected operations.
- Errors use detail string or validation array. Common 401/403/404/409/413/415/422/503. Internal database errors hidden.

## Frontend contract inspection

HazardReportForm sends hazard_category_id, category_name, reported_at, latitude, longitude, description, image. Adapter must strip category_name, convert browser-local time using new Date(value).toISOString(), use multipart when image present. HazardList/HazardMapList/HazardMarker expect numeric coordinates and snake_case fields; unwrap items and paginate. HazardDetailsPanel/HazardMapDetails expect reporter.full_name, images[].image_url, confirm_count, flag_count, reliability_level and updates; present. ReportUpdateTimeline expects user_name/update_note/updated_at. MyReportsPage and UpdateHazardPage map to mine/update routes. VerificationButtons/HazardDetailsPage simulate votes; use detail/counts user_vote. ManageHazardsPage searches reporter names and flags; search/has_flags supports these. ReviewHazardPage and OutdatedReportsPage map to admin moderation/history/outdated endpoints. The four API files hazardApi.js, adminHazardApi.js, verificationApi.js, reportUpdateApi.js are empty. axiosClient.js uses /api base and bearer header: avoid duplicated /api. Private images need authenticated blob fetch rather than plain img tags; public images need correct proxy/origin. Image caption absent in schema. Public list does not personalize user_vote; use authenticated detail/counts. This is source-level compatibility with adapters, not live integration. UI remains mock-based. No browser build or test performed.

## Deployment gate

Verify exact requirements installation, MySQL hazard integration/concurrency and real React adapters/browser tests. Use HTTPS, rate limits, private storage and backups. Phase 5 can build on verified backend contracts but full release readiness is conditional.

## Status transitions

- `pending` → archived, flagged, outdated, removed, under_review, verified
- `verified` → archived, flagged, outdated, removed, under_review
- `flagged` → archived, outdated, removed, under_review, verified
- `under_review` → archived, flagged, outdated, removed, verified
- `outdated` → archived, flagged, removed, under_review, verified
- `archived` → removed, under_review, verified
- `removed` → none

## Complete endpoint index (generated from OpenAPI)

| Method | Path | Operation |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/refresh` | Refresh |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/users/me` | Current |
| PUT | `/api/users/me` | Edit |
| POST | `/api/users/me/password` | Password |
| GET | `/api/users/me/contributions` | Contributions |
| GET | `/api/admin/users` | Users |
| GET | `/api/admin/users/{uid}` | Detail |
| PATCH | `/api/admin/users/{uid}/status` | Status |
| GET | `/api/resource-categories` | List Categories |
| GET | `/api/resource-categories/{category_id}` | Get Category |
| GET | `/api/resources/markers` | Resources |
| GET | `/api/resources` | Resources |
| GET | `/api/resources/nearby` | Nearby |
| GET | `/api/resources/{resource_id}` | Detail |
| GET | `/api/admin/resources` | Resources |
| POST | `/api/admin/resources` | Create |
| GET | `/api/admin/resources/{resource_id}` | Detail |
| PATCH | `/api/admin/resources/{resource_id}` | Update |
| PUT | `/api/admin/resources/{resource_id}` | Replace |
| DELETE | `/api/admin/resources/{resource_id}` | Delete |
| PATCH | `/api/admin/resources/{resource_id}/activation` | Activation |
| PATCH | `/api/admin/resources/{resource_id}/availability` | Availability |
| GET | `/api/hazard-categories` | List Categories |
| GET | `/api/hazard-categories/{category_id}` | Detail |
| GET | `/api/hazards/markers` | Listing |
| GET | `/api/hazards` | Listing |
| POST | `/api/hazards` | Create |
| GET | `/api/hazards/nearby` | Nearby |
| GET | `/api/hazards/mine` | Mine |
| GET | `/api/hazards/{report_id}` | Detail |
| PATCH | `/api/hazards/{report_id}` | Edit |
| GET | `/api/hazards/{report_id}/images` | Image List |
| POST | `/api/hazards/{report_id}/images` | Upload |
| GET | `/api/hazards/{report_id}/images/{image_id}` | Image Content |
| DELETE | `/api/hazards/{report_id}/images/{image_id}` | Remove Image |
| GET | `/api/hazards/{report_id}/updates` | History |
| POST | `/api/hazards/{report_id}/updates` | Add |
| GET | `/api/hazards/{report_id}/verifications` | Counts |
| POST | `/api/hazards/{report_id}/verifications` | Submit |
| POST | `/api/hazards/{report_id}/confirm` | Confirm |
| POST | `/api/hazards/{report_id}/flag` | Flag |
| GET | `/api/admin/hazards` | Listing |
| GET | `/api/admin/hazards/outdated` | Outdated |
| GET | `/api/admin/hazards/{report_id}` | Detail |
| DELETE | `/api/admin/hazards/{report_id}` | Remove |
| GET | `/api/admin/hazards/{report_id}/verifications` | Verifications |
| PATCH | `/api/admin/hazards/{report_id}/status` | Moderate |
| GET | `/api/admin/hazards/{report_id}/activity` | Activity |
| GET | `/api/health` | Health check |
| GET | `/` | Root |
| GET | `/api/ready` | Readiness |

## Retained Phase 3 and earlier API documentation

## 2. Phase 3 endpoint inventory

| Method | Path | Access | Success |
|---|---|---|---|
| GET | `/api/resource-categories` | Public | 200, array of approved categories |
| GET | `/api/resource-categories/{category_id}` | Public | 200, category object |
| GET | `/api/resources` | Public | 200, paginated resources |
| GET | `/api/resources/markers` | Public | 200, paginated resources with numeric coordinates and marker metadata |
| GET | `/api/resources/nearby` | Public | 200, paginated nearby resources, distance ascending by default |
| GET | `/api/resources/{resource_id}` | Public | 200, resource object |
| GET | `/api/admin/resources` | Admin | 200, paginated resources including inactive or unavailable |
| POST | `/api/admin/resources` | Admin | 201, created resource |
| GET | `/api/admin/resources/{resource_id}` | Admin | 200, resource object |
| PATCH | `/api/admin/resources/{resource_id}` | Admin | 200, partially updated resource |
| PUT | `/api/admin/resources/{resource_id}` | Admin | 200, replacement of writable fields |
| PATCH | `/api/admin/resources/{resource_id}/activation` | Admin | 200, resource with updated `is_active` |
| PATCH | `/api/admin/resources/{resource_id}/availability` | Admin | 200, resource with updated `status` |
| DELETE | `/api/admin/resources/{resource_id}` | Admin | 204, no response body (soft deletion) |

The public policy is intentionally stricter than simply active: only resources that are **active, available, not deleted and in an approved category** are returned. This preserves the existing React map/detail behavior. Public requests cannot reveal hidden resources using filters or direct IDs. Admins can read unavailable and inactive resources through the admin endpoints, but deleted records are not listed or retrievable through the resource APIs. Soft deletion sets `deleted_at` and `is_active=false`; there is no restore endpoint. Activation does not change availability and availability does not change activation. The user and administrator access JWTs are still validated against account status and the server-side session. All administrator writes use the existing actor identity and append an activity log in the same transaction; clients cannot assign creator/updater IDs or deletion timestamps.

### Category records

Category responses contain `category_id`, `slug`, `category_name`, `marker_icon`, `created_at`, `updated_at`. The six approved categories are:

| Slug / marker icon | Category label |
|---|---|
| shelter | Emergency Shelter |
| medical | Medical Facility |
| water | Drinking-Water Point |
| food | Food Distribution Center |
| charging | Charging Station |
| evacuation | Evacuation Point |

Use category IDs from the live category endpoint rather than hard-coding IDs. No API permits creating, renaming or deleting categories.

### Resource write contract

Create and PUT require `category_id`, `name`, `address`, `latitude`, and `longitude`. The optional fields are `description` (up to 1000 characters), `contact_info` (up to 150 characters), `status` (defaults to `available`), and `is_active` (defaults to `true`). Name and address are trimmed, nonblank, and limited to 150 and 255 characters respectively. Coordinates must be finite numeric values between -90 and 90 for latitude and -180 and 180 for longitude. Storage uses the approved decimal precision (six decimal places). Category IDs must exist in the approved categories. Null is permitted only for contact information and description. Unknown write fields are rejected.

Example JSON for a **fictional test resource only** (replace the category ID with the corresponding live value):

```json
{
  "category_id": 1,
  "name": "Test Shelter",
  "address": "Test address, Dhaka",
  "latitude": 23.75,
  "longitude": 90.4,
  "description": "Fictional resource for API testing only.",
  "contact_info": null,
  "status": "available",
  "is_active": true
}
```

PATCH accepts any nonempty subset of writable fields. Use PATCH for the existing React edit form so that an omitted `is_active` retains its current value. PUT replaces all writable fields, including optional fields with their defaults if omitted. Deactivation/reactivation requests send `{"is_active": false}` or `{"is_active": true}`. Availability requests send `{"status": "unavailable"}` or `{"status": "available"}`.

All successful resource detail and write responses contain these keys:

- `resource_id`, `category_id`, `category_name`, `marker_icon`
- `name`, `address`, `latitude`, `longitude`, `description`, `contact_info`
- `status`, `is_active`, `created_by`, `updated_by`, `created_at`, `updated_at`
- `distance_km` (computed float or null; not a database field)

Coordinates are JSON numbers, not Decimal strings. The category name and marker icon are joined from the approved category table, not separately stored on resources. Timestamps follow the existing backend's UTC convention and are serialized as ISO 8601 strings without an explicit timezone suffix. `distance_km` is only populated when the list request provides an origin. No real emergency facility data is seeded by Phase 3.

### Filters, pagination and sorting

The four list variants (public, markers, nearby and admin) share the same filter model.

| Query parameter | Meaning / constraints |
|---|---|
| `search` | Up to 200 characters; case-insensitive words searched across name, address and category name. Admin additionally searches contact info and resource ID. All words must match at least one field. LIKE special characters are escaped. |
| `name` | Case-insensitive substring of name, up to 150 characters |
| `location` | Case-insensitive substring of address, up to 255 characters |
| `category_id` | Positive category ID; repeat parameter for up to six IDs, OR within category selection |
| `status` | `available` or `unavailable` |
| `is_active` | `true` or `false` |
| `latitude`, `longitude` | Origin coordinates, supplied together; same geographic bounds as write requests |
| `radius_km` | Positive radius, up to 20,040 km; requires origin |
| `page` | 1-based, default 1, max 1,000,000 |
| `page_size` | Default 50, minimum 1, maximum 200 |
| `sort_by` | `name` (default), `created_at`, `distance`; nearby defaults to `distance` |
| `sort_order` | `asc` (default) or `desc` |

Distinct filters are combined with AND. Distance sorting requires both origin coordinates. The dedicated nearby route also requires a radius. Haversine great-circle distance uses an Earth radius of 6371.0088 km; this is approximate straight-line distance, not road distance or travel time. Radius inclusion is evaluated before rounding the returned distance. The radius query uses a conservative latitude bounding box before computing exact Haversine distances in Python, including across the antimeridian. Geospatial queries may still scan and sort many matching candidates; this implementation has not been load-tested on a large dataset. Ordinary non-distance queries paginate in SQL. Results have stable ID tie-breaking. Database collation may affect multilingual name/search behavior; verify it on the production MySQL collation.

Examples (relative to backend origin):

```text
GET /api/resources?category_id=1&category_id=2&search=dhaka&page=1&page_size=20
GET /api/resources?name=shelter&location=dhaka&sort_by=created_at&sort_order=desc
GET /api/resources/nearby?latitude=23.75&longitude=90.4&radius_km=5
GET /api/resources/markers?latitude=23.75&longitude=90.4&radius_km=5&sort_by=distance
GET /api/admin/resources?status=unavailable&is_active=true
```

A list response is an object, not a bare array:

```json
{
  "items": [],
  "total": 0,
  "page": 1,
  "page_size": 50,
  "total_pages": 0
}
```

Nonempty responses use the same envelope with complete resource objects in `items`. A page beyond the last page returns an empty `items` array and preserves the filtered total. Marker responses intentionally use the same envelope and resource shape, so a pin click can reuse the full object without another request. Fetch additional pages for all markers when the total exceeds the page size; the first page is not the full map.

### Errors and authorization

Admin calls require `Authorization: Bearer <access_token>` (use the existing Phase 2 login). Public endpoints do not require authentication. HTTP 401 means missing/invalid/expired credentials, 403 means authenticated but forbidden (including suspended accounts), 404 means resource/category missing or not publicly visible, 422 means input validation failure, and 503 is a sanitized database-operation failure. The existing HTTP error envelope is `{"detail": "message"}`. Field-level 422 errors use `{"detail": [{"loc": [...], "msg": "message"}]}`; business-rule validation may return a detail string. No SQL statements or driver exception messages are returned. A 204 DELETE response has no JSON body. Admin audit updates and resource writes commit together; session closure rolls back an unsuccessful transaction.

## 3. Existing Phase 1 and 2 endpoints (retained)

| Method | Path | Access |
|---|---|---|
| GET | `/` | Public |
| GET | `/api/health` | Public |
| GET | `/api/ready` | Public |
| GET | `/docs` | Public, Swagger UI |
| GET | `/docs/oauth2-redirect` | Public, Swagger helper |
| GET | `/redoc` | Public, ReDoc |
| GET | `/openapi.json` | Public, OpenAPI schema |
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Trusted web client |
| POST | `/api/auth/refresh` | Trusted web client and refresh cookie |
| POST | `/api/auth/logout` | Trusted web client and refresh cookie |
| GET | `/api/users/me` | Authenticated |
| PUT | `/api/users/me` | Authenticated |
| POST | `/api/users/me/password` | Authenticated |
| GET | `/api/users/me/contributions` | Authenticated |
| GET | `/api/admin/users` | Admin |
| GET | `/api/admin/users/{uid}` | Admin |
| PATCH | `/api/admin/users/{uid}/status` | Admin |

The existing authentication contract remains unchanged: registration accepts `full_name`, `email`, `password`; login returns `access_token`, `token_type`, `user` with an HttpOnly refresh cookie. Login, refresh and logout require `X-ResQMap-Client: web`, matching `FRONTEND_ORIGIN` when an Origin header is present, and credentials enabled in the browser. The access token is sent as bearer authorization. Refresh rotation, session revocation, suspension and password-change handling remain those of Phase 2. The administrator user list uses `offset` and `limit` as before; resource lists use the new page envelope.


## Phase 5 administrator extension (0.5.0)

The Phase 4 schema and migration head `0003` are unchanged. Existing user list array responses, resource management and hazard moderation contracts are preserved. New routes: `GET /api/admin/dashboard`, `GET /api/admin/users/paginated`, `PATCH /api/admin/users/{uid}/role`, `GET /api/admin/activity-logs`, `GET /api/admin/activity-logs/{log_id}`. The admin hazard list and outdated list accept inclusive `date_from` and `date_to` filters on reported_at. Role changes and suspensions revoke sessions; self-demotion and self-suspension are blocked. Central activity payloads expose allowlisted operational fields only. Use the companion Phase 5 Admin API guide and generated OpenAPI specification for exact contracts. Default tests use isolated SQLite; MySQL 8 and live frontend integration remain unverified. No Phase 6 code is included.

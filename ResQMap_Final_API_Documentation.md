# ResQMap — final API documentation

This reference enumerates the 59 operations registered by the FastAPI application. The complete machine-readable request/response schemas are in `ResQMap_Final_OpenAPI.json`; interactive Swagger is `/docs`. Existing Phase 5 application source is unchanged, so its API contract is preserved. The frontend uses `/api` as its base URL and relative endpoint paths in its central Axios services.

## Authentication and response conventions

- Registration returns a user record. Login and refresh return `{access_token, token_type, user}` and set an HttpOnly refresh cookie scoped to `/api/auth`. Send `X-ResQMap-Client: web` and a matching `Origin` when supplied to login/refresh/logout; requests must use the correct configured frontend origin. Authenticated operations send `Authorization: Bearer <access_token>`. Frontend token storage is in memory; cookie rotation is coordinated and one failed 401 request can retry after refresh. Log out to revoke the session. Password and role changes revoke sessions. Admin routes require an active administrator.
- Pagination envelope: `items`, `total`, `page`, `page_size`, `total_pages`. Page size generally defaults to 50, max 200. The original `/api/admin/users` returns an array with legacy offset/limit or page/page_size; `/api/admin/users/paginated` returns the envelope. Category and history endpoints return arrays. List adapters fetch all pages and then apply UI filters locally; server filtering is also available, as documented below.
- Timestamps are UTC; naive ISO timestamps are normalized in the frontend to UTC. IDs and coordinates are numbers. Validation errors return 422; 401 authentication failures, 403 forbidden, 404 missing/hidden records, 409 invalid lifecycle or duplicate vote, 413 oversized uploads, 415 unsupported media, and sanitized 503 database failures are possible. Error detail may be a string or list.
- Public resources must be available, active and not soft-deleted. Unavailable/inactive resources are admin-only. Public hazard statuses: pending, verified, flagged, under_review, outdated. Archived and removed reports are hidden from public lists; access is determined by backend ownership/admin policy. A custom hazard title or address is not persisted because the approved schema lacks those columns. Title is derived from category. Votes never promote a report to verified; one immutable vote per user/report, not on own or closed reports. Admin status transitions preserve history.
- Resource writes: required `category_id`, `name`, `address`, `latitude`, `longitude`; optional `contact_info`, `description`, `status`, `is_active`. Status available/unavailable. Latitude [-90,90], longitude [-180,180]. Hazard creation accepts JSON or multipart with `hazard_category_id`, `description` (20–1000 chars), latitude, longitude, `reported_at` (ISO 8601), optional multipart `image`. Do not send title, status, reporter or other unsupported write fields. Image upload to an existing report uses a single multipart `image`; default 5 MB, JPEG/PNG/WebP, max 5 images/report by default. Backend validates and re-encodes image bytes; image retrieval is guarded by report visibility, uses binary content, and deletion is authorized. Report update body: `update_note`. Verification body: `verification_type` (confirm/flag), optional `comment`. Status moderation: `status`, optional `reason`. Admin user status: `account_status`; role change: `role`.

## Endpoint inventory and parameters

The table is derived from the actual OpenAPI specification. Public-read routes do not require credentials except where noted; optional auth routes may use a bearer token for ownership-specific information. See schemas for field types and validation limits.

| Method | Endpoint | Access | Query parameters | Success |
|---|---|---|---|---|
| POST | `/api/auth/register` | Public | — | 201 |
| POST | `/api/auth/login` | Session/client origin | — | 200 |
| POST | `/api/auth/refresh` | Session/client origin | — | 200 |
| POST | `/api/auth/logout` | Session/client origin | — | 204 |
| GET | `/api/users/me` | Active account | — | 200 |
| PUT | `/api/users/me` | Active account | — | 200 |
| POST | `/api/users/me/password` | Active account | — | 204 |
| GET | `/api/users/me/contributions` | Active account | — | 200 |
| GET | `/api/admin/users` | Admin | `search`, `role`, `account_status`, `offset`, `limit`, `page`, `page_size` | 200 |
| GET | `/api/admin/users/paginated` | Admin | `search`, `role`, `account_status`, `offset`, `limit`, `page`, `page_size` | 200 |
| GET | `/api/admin/users/{uid}` | Admin | — | 200 |
| PATCH | `/api/admin/users/{uid}/status` | Admin | — | 200 |
| PATCH | `/api/admin/users/{uid}/role` | Admin | — | 200 |
| GET | `/api/resource-categories` | Public | — | 200 |
| GET | `/api/resource-categories/{category_id}` | Public | — | 200 |
| GET | `/api/resources/markers` | Public | `search`, `name`, `location`, `category_id`, `status`, `is_active`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/resources` | Public | `search`, `name`, `location`, `category_id`, `status`, `is_active`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/resources/nearby` | Public | `search`, `name`, `location`, `category_id`, `status`, `is_active`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/resources/{resource_id}` | Public | — | 200 |
| GET | `/api/admin/resources` | Admin | `search`, `name`, `location`, `category_id`, `status`, `is_active`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| POST | `/api/admin/resources` | Admin | — | 201 |
| GET | `/api/admin/resources/{resource_id}` | Admin | — | 200 |
| PATCH | `/api/admin/resources/{resource_id}` | Admin | — | 200 |
| PUT | `/api/admin/resources/{resource_id}` | Admin | — | 200 |
| DELETE | `/api/admin/resources/{resource_id}` | Admin | — | 204 |
| PATCH | `/api/admin/resources/{resource_id}/activation` | Admin | — | 200 |
| PATCH | `/api/admin/resources/{resource_id}/availability` | Admin | — | 200 |
| GET | `/api/hazard-categories` | Public | — | 200 |
| GET | `/api/hazard-categories/{category_id}` | Public | — | 200 |
| GET | `/api/hazards/markers` | Public | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/hazards` | Public | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| POST | `/api/hazards` | Active account | — | 201 |
| GET | `/api/hazards/nearby` | Public | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/hazards/mine` | Active account | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order` | 200 |
| GET | `/api/hazards/{report_id}` | Public/optional auth, visibility rules | — | 200 |
| PATCH | `/api/hazards/{report_id}` | Active account | — | 200 |
| GET | `/api/hazards/{report_id}/images` | Public/optional auth, visibility rules | — | 200 |
| POST | `/api/hazards/{report_id}/images` | Active account | — | 201 |
| GET | `/api/hazards/{report_id}/images/{image_id}` | Public/optional auth, visibility rules | — | 200 |
| DELETE | `/api/hazards/{report_id}/images/{image_id}` | Active account | — | 204 |
| GET | `/api/hazards/{report_id}/updates` | Public/optional auth, visibility rules | — | 200 |
| POST | `/api/hazards/{report_id}/updates` | Active account | — | 201 |
| GET | `/api/hazards/{report_id}/verifications` | Public/optional auth, visibility rules | — | 200 |
| POST | `/api/hazards/{report_id}/verifications` | Active account | — | 201 |
| POST | `/api/hazards/{report_id}/confirm` | Active account | — | 201 |
| POST | `/api/hazards/{report_id}/flag` | Active account | — | 201 |
| GET | `/api/admin/hazards` | Admin | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order`, `date_from`, `date_to` | 200 |
| GET | `/api/admin/hazards/outdated` | Admin | `search`, `hazard_category_id`, `status`, `has_flags`, `latitude`, `longitude`, `radius_km`, `page`, `page_size`, `sort_by`, `sort_order`, `date_from`, `date_to` | 200 |
| GET | `/api/admin/hazards/{report_id}` | Admin | — | 200 |
| DELETE | `/api/admin/hazards/{report_id}` | Admin | — | 204 |
| GET | `/api/admin/hazards/{report_id}/verifications` | Admin | — | 200 |
| PATCH | `/api/admin/hazards/{report_id}/status` | Admin | — | 200 |
| GET | `/api/admin/hazards/{report_id}/activity` | Admin | — | 200 |
| GET | `/api/admin/dashboard` | Admin | `recent_limit` | 200 |
| GET | `/api/admin/activity-logs` | Admin | `date_from`, `date_to`, `admin_id`, `admin_name`, `action_type`, `target_type`, `search`, `page`, `page_size` | 200 |
| GET | `/api/admin/activity-logs/{log_id}` | Admin | — | 200 |
| GET | `/api/health` | Public | — | 200 |
| GET | `/` | Public | — | 200 |
| GET | `/api/ready` | Public | — | 200 |

## Lifecycle transitions

- pending → verified, flagged, under_review, outdated, archived, removed.
- verified → flagged, under_review, outdated, archived, removed.
- flagged → verified, under_review, outdated, archived, removed.
- under_review → verified, flagged, outdated, archived, removed.
- outdated → verified, flagged, under_review, archived, removed.
- archived → under_review, verified, removed.
- removed → no further transitions.

Aliases accepted for administrative status change: resolved → archived; rejected → removed; expired → outdated. Old records are not automatically deleted. Outdated candidates use the configured age threshold (72 hours by default). Report dates in admin filters use `reported_at`; activity log date filters use recorded action time. Nearby results use geographic (straight-line) distance, not routing.

## Frontend adapter mapping

| Area | Service modules | Contract |
|---|---|---|
| Authentication/profile | authApi.js, axiosClient.js, userApi.js | session token/user, profile name, contributions; password endpoint exists but no password-change UI in this release |
| Public map and resources | categoryApi.js, resourceApi.js, hazardApi.js, LiveDataContext.jsx | paginated lists, numeric coordinates, category icons, detail objects |
| Report creation and detail | hazardApi.js, contracts.js, reportUpdateApi.js | JSON/multipart, normalized times, images and updates |
| Community votes | verificationApi.js | counts, user_vote, reliability_level |
| Admin users | adminUserApi.js | paginated list, role/status writes, detail with reports and history |
| Admin resources | adminResourceApi.js | resource writes, soft delete, activation/availability |
| Admin hazards | adminHazardApi.js | date/status/flag filters, outdated lists, status and activity |
| Admin dashboard/logs | adminDashboardApi.js | aggregate counts, recent reports using reporter_name, category breakdowns, log envelope |

Browser integration has not been verified. The current frontend intentionally loads all pages before applying local filters, which is appropriate for small university demonstration datasets but not yet benchmarked for large production datasets. Full details of JSON request bodies, responses and allowed fields are in the accompanying OpenAPI JSON.

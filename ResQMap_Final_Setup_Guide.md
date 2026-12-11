# ResQMap — final setup guide (Windows PowerShell)

**Release status:** complete source delivery; 126 backend tests passed, 1 MySQL-only skipped; 6 frontend contract tests passed. Production frontend build blocked by DNS; browser verification not completed. Do not treat this as a demonstration-ready certification.

## 1. Prerequisites

- Windows PowerShell, Python 3.12 (the project's pinned target), Node.js 22 LTS (22.16.0 tested for dependency-free contract tests), npm, MySQL 8, internet access for package installation and OpenStreetMap tiles. Python 3.13.5 was used for the actual isolated tests here; exact pinned Python dependencies were not reproduced.
- Extract `ResQMap_Final.zip` to a new directory or back up an existing project before replacing files. Preserve your existing local `.env`, database and uploaded images. Never copy production data into the test environment. The ZIP contains `backend/`, `frontend/` and release documentation at its root.

```powershell
py -3.12 --version
node --version
npm --version
mysql --version
```

## 2. MySQL database setup

Use an existing correctly configured Phase 5 database if available. Back up it and its uploads first. Do not drop or reset it. For a **new local database only**, sign in to your MySQL server using an authorized account (`mysql -u root -p`, or MySQL Workbench). Run the following SQL after replacing the example password text with a unique strong password. If the user already exists, do not overwrite its credentials; use its existing password or coordinate a credential change with the database administrator.

```sql
CREATE DATABASE IF NOT EXISTS resqmap_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'resqmap_user'@'localhost' IDENTIFIED BY 'REPLACE_WITH_YOUR_OWN_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON resqmap_db.* TO 'resqmap_user'@'localhost';
```

The database-specific grants permit the development migrations. For production, use separate migration and least-privilege application accounts. MySQL host-account matching may depend on local configuration; use the host corresponding to the account you provisioned. No real credentials are shipped. MySQL is not runtime-certified in this release.

## 3. Backend setup (PowerShell terminal A, from project root)

```powershell
Set-Location backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME to your development database. The example's JWT secret and password are deliberately blank. Keep a previously configured JWT secret if preserving sessions. Generate a new secret locally when needed:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Paste it into `JWT_SECRET_KEY` in your private `.env`. Set `FRONTEND_ORIGIN=http://localhost:5173`, `APP_HOST=127.0.0.1`, `APP_PORT=8000`. Use persistent private writable `UPLOAD_DIR=uploads`; back it up with the database. Keep `APP_ENV=development` for local HTTP, and configure HTTPS and secure cookies for non-development deployment.

Verify database identity and version before migrating:

```powershell
Remove-Item Env:RESQMAP_TEST_SQLITE -ErrorAction SilentlyContinue
Remove-Item Env:RESQMAP_TEST_MYSQL -ErrorAction SilentlyContinue
python -c "from app.database.session import engine; from sqlalchemy import text; c=engine.connect(); print(c.execute(text('SELECT DATABASE(), VERSION()')).one()); c.close()"
python -m alembic current
python -m alembic upgrade head
python -m alembic current
```

Expected head: `0003`. Migration 0001 creates the schema, 0002 seeds six resource and five hazard categories, 0003 adds resource activation. No later DDL. Do not stamp a database to bypass migration failures. Verify backups before MySQL DDL, which may auto-commit.

If no administrator exists, run the interactive creation command and enter your own name, email and password. Do not seed fictional emergencies.

```powershell
python -m scripts.create_admin
python -m app.main
```

Backend: http://127.0.0.1:8000 ; Swagger: http://127.0.0.1:8000/docs ; health: http://127.0.0.1:8000/api/health ; database readiness: http://127.0.0.1:8000/api/ready . A readiness response of 503 indicates a database connectivity problem.

## 4. Frontend registry connectivity and installation (PowerShell terminal B, from project root)

```powershell
Set-Location frontend
node --version
npm --version
npm config get registry
Resolve-DnsName registry.npmjs.org
Test-NetConnection registry.npmjs.org -Port 443
npm ping --registry=https://registry.npmjs.org/ --fetch-retries=0 --fetch-timeout=15000
```

This release environment failed DNS resolution with `EAI_AGAIN`. If you encounter the same problem, check network connection, DNS, firewall, corporate proxy or VPN configuration. `npm config get proxy` and `npm config get https-proxy` can help identify incorrect settings; never publish proxy credentials. Do not disable TLS verification, change lockfile dependencies, or remove packages just to bypass the issue. If you have a legitimate institutional registry, ask your administrator how to access the locked package URLs. Once registry connectivity is restored, run:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm ci
npm test
npm run build
npm run dev
```

Open **http://localhost:5173** (not 127.0.0.1:5173 unless you also change `FRONTEND_ORIGIN`). Vite proxies `/api` to `http://127.0.0.1:8000`. Keep `VITE_API_URL=/api` for same-origin cookies. Never put a password, JWT secret or token in a VITE variable: those variables are public browser configuration. `npm ci` installs the lockfile exactly; do not substitute `npm install` merely to make it pass. If the build succeeds on your machine, stop the dev server and run `npm run preview` to test the built assets at the same origin. Production deployment requires a reverse proxy for `/api` and SPA fallback for client routes; Vite dev/preview is not a production server.

## 5. Tests (separate terminal, backend virtual environment)

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
Remove-Item Env:RESQMAP_TEST_MYSQL -ErrorAction SilentlyContinue
python -m pytest --collect-only -q
python -m pytest -q -r s
python -m pytest tests/api/test_phase6_workflows.py -v
python -m pytest tests/test_foundation.py -v -r s
```

The default suite uses temporary SQLite databases and upload directories. It does not target the configured production database. The opt-in MySQL foundation test requires an isolated MySQL 8 schema whose name ends with `_test`, a separate authorized account, and private process environment configuration (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET_KEY`). Never point these commands at the main database. Set `RESQMAP_TEST_MYSQL=1` only for that isolated test; clear `RESQMAP_TEST_SQLITE` first. Run `python -m pytest tests/test_foundation.py::test_mysql_foundation -v` and remove the flag afterward. It tests only the foundation, not full MySQL concurrency or all API workflows.

```powershell
# With the isolated MySQL test environment already configured:
Remove-Item Env:RESQMAP_TEST_SQLITE -ErrorAction SilentlyContinue
$env:RESQMAP_TEST_MYSQL = '1'
python -m pytest tests/test_foundation.py::test_mysql_foundation -v
Remove-Item Env:RESQMAP_TEST_MYSQL -ErrorAction SilentlyContinue
```

Frontend tests: from `frontend`, run `npm test` (dependency-free contract checks), then `npm run build` once installation succeeds. See test report for actual output and the browser acceptance checklist.

## 6. Local acceptance gate

Use a separate development database and truthful resource records or clearly isolated test-only records. Test as a guest, two ordinary accounts and a separate administrator. Verify map rendering and tile loading, mobile navigation, authentication, submissions and images, confirmation/flagging, My Reports, moderation, user/role/resource management, statistics/logs and logout. Confirm that suspended users and guests cannot use protected operations, and that a refresh preserves the session only when valid. Do not mark demonstration readiness until both the production build and browser checks pass. Never rely on this university project as the sole source of emergency information.

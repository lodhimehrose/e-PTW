# SMA e-Permit Portal — running on your own server (Docker Compose)

This repository is the complete source code of the SMA e-Permit Portal (website, contractor
portal and admin panel). It can run in two ways:

| | Option B — complete system (recommended for SMA IT) | Option A — website only |
|---|---|---|
| Compose file | `docker-compose.yml` | `docker-compose.app-only.yml` |
| Settings file | `.env.docker.example` → `.env` | `.env.app-only.example` → `.env` |
| Website, portal, admin panel | On your server | On your server |
| Database, logins, file storage | **On your server** (self-hosted Supabase) | Supabase cloud |
| Who maintains the database | SMA IT | Supabase |

## What runs

**Option B** (`docker-compose.yml`)

| Service | What it does |
|---|---|
| `proxy` | Caddy. The only public entry point (ports 80/443): the website, plus `/auth/v1`, `/rest/v1`, `/storage/v1` for the database APIs. Handles HTTPS. |
| `app` | The e-Permit web application (Next.js, built from `Dockerfile`). |
| `epermit-migrate` | Creates and updates the e-Permit tables from `supabase/migrations`, then stops. Runs on every start; safe to repeat. |
| `cron` | Calls the daily job at 07:00 UAE time (expiry, reminders, clearing Deleted after 30 days). |
| `db` | PostgreSQL 17 (Supabase image). Data in `deploy/supabase/volumes/db/data`. |
| `auth`, `rest`, `storage`, `imgproxy`, `api-gw`, `meta`, `studio`, `realtime`, `functions`, `supavisor` | The official self-hosted Supabase services (release `self-hosted/v0.8.6`). Uploaded files are stored in `deploy/supabase/volumes/storage`. |

The database, its connection pooler and the Supabase dashboard listen **only on the server itself**
(127.0.0.1). Nothing but ports 80 and 443 is exposed to the network.

**Option A** (`docker-compose.app-only.yml`): `proxy`, `app` and `cron` only.

## Requirements

- Linux server (Ubuntu 22.04/24.04 or RHEL 9 family), 2 vCPU, 4 GB RAM minimum (8 GB recommended for Option B), 40 GB disk.
- Docker Engine 24+ with the Compose plugin (`docker compose version` ≥ 2.24).
- A host name for the portal, e.g. `epermit.sma.ac.ae`, pointing to the server.
- Internet access during the build (npm packages and the Google font used by the site).

## Option B — complete system

```bash
# 1. Settings
cp .env.docker.example .env
sh deploy/supabase/utils/generate-keys.sh --update-env   # creates every database/API secret in .env
openssl rand -hex 32                                     # paste the result into CRON_SECRET in .env

# 2. Edit .env — the "SMA e-Permit Portal" section at the end:
#    PUBLIC_HOSTNAME, SITE_ADDRESS, ADMIN_EMAIL, email sending (Microsoft 365 recommended).
#    Use the same host in SUPABASE_PUBLIC_URL, API_EXTERNAL_URL, SITE_URL and ADDITIONAL_REDIRECT_URLS.

# 3. Start
docker compose up -d --build
docker compose ps            # all services "healthy"/"running"; epermit-migrate "exited (0)"
docker compose logs -f app   # application log
```

Open `https://<your host>`.

If you move the existing data from Supabase cloud (below), everyone keeps their login. For a fresh
start, create the EHS officer login (the `ADMIN_EMAIL` address) in the Supabase dashboard:
**Authentication → Add user**, enter the email and a password, tick **Auto confirm**. Other SMA staff
are then added by the EHS officer in **Admin → Team**.

### Supabase dashboard (database administration)

Only reachable from the server itself. From your PC, open an SSH tunnel and browse to it:

```bash
ssh -L 8000:127.0.0.1:8000 user@your-server
# then open http://localhost:8000 — user DASHBOARD_USERNAME, password DASHBOARD_PASSWORD from .env
```

### Moving the existing data from Supabase cloud (one time)

Do this right after the first start, before anyone uses the new system.

1. In the Supabase cloud dashboard: **Connect → Session pooler**, copy the connection string
   (replace `[YOUR-PASSWORD]` with the database password). Call it `CLOUD_DB_URL`.
2. Export the records and the user accounts:

```bash
CLOUD_DB_URL='postgresql://postgres.xxxx:password@aws-0-xx.pooler.supabase.com:5432/postgres'
IMG=supabase/postgres:17.6.1.136
docker run --rm -v "$PWD:/out" $IMG pg_dump "$CLOUD_DB_URL" --data-only --schema=public -f /out/public-data.sql
docker run --rm -v "$PWD:/out" $IMG pg_dump "$CLOUD_DB_URL" --data-only -t auth.users -t auth.identities -f /out/auth-data.sql
```

3. Load them into the new database (the empty starter rows are removed first):

```bash
docker compose exec -T db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 \
  -c "truncate public.settings, public.counters, public.submissions, public.team_members cascade;"
docker compose exec -T db psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -1 < auth-data.sql
docker compose exec -T db sh -c 'psql -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -1 \
  -c "set session_replication_role = replica" -f /dev/stdin' < public-data.sql
```

4. Copy the uploaded files (signatures, PDFs, trade licences, Emirates IDs) with
   [rclone](https://rclone.org). In the cloud dashboard: **Storage → S3 Connection**, create an
   access key, and note the endpoint and region.

```bash
export RCLONE_CONFIG_CLOUD_TYPE=s3 RCLONE_CONFIG_CLOUD_PROVIDER=Other
export RCLONE_CONFIG_CLOUD_ENDPOINT='https://<project-ref>.storage.supabase.co/storage/v1/s3'
export RCLONE_CONFIG_CLOUD_REGION='<region>'
export RCLONE_CONFIG_CLOUD_ACCESS_KEY_ID='<cloud key id>' RCLONE_CONFIG_CLOUD_SECRET_ACCESS_KEY='<cloud secret>'

export RCLONE_CONFIG_LOCAL_TYPE=s3 RCLONE_CONFIG_LOCAL_PROVIDER=Other
export RCLONE_CONFIG_LOCAL_ENDPOINT='http://127.0.0.1:8000/storage/v1/s3'
export RCLONE_CONFIG_LOCAL_REGION="$(grep ^REGION= .env | cut -d= -f2)"
export RCLONE_CONFIG_LOCAL_ACCESS_KEY_ID="$(grep ^S3_PROTOCOL_ACCESS_KEY_ID= .env | cut -d= -f2)"
export RCLONE_CONFIG_LOCAL_SECRET_ACCESS_KEY="$(grep ^S3_PROTOCOL_ACCESS_KEY_SECRET= .env | cut -d= -f2)"
export RCLONE_CONFIG_LOCAL_FORCE_PATH_STYLE=true RCLONE_CONFIG_CLOUD_FORCE_PATH_STYLE=true

rclone copy cloud:submissions local:submissions --progress
```

Everyone keeps their existing login and password. If the user-account import reports a column that
does not exist, the Supabase cloud project is on a newer Auth version: update `deploy/supabase`
to the latest `self-hosted` release and run it again. Check a few permits and PDFs in the admin panel,
then point the host name at the new server.

## Option A — website only (database stays on Supabase cloud)

```bash
cp .env.app-only.example .env
# fill in the Supabase URL and keys (cloud dashboard → Project Settings → API), SITE_URL,
# SITE_ADDRESS, ADMIN_EMAIL, CRON_SECRET and email sending
docker compose -f docker-compose.app-only.yml up -d --build
```

## HTTPS

Set in `.env`:

- **Server reachable from the internet** — `SITE_ADDRESS=epermit.sma.ac.ae`, `TLS_SETTING=` (empty).
  A free certificate is obtained and renewed automatically (ports 80 and 443 must be open).
- **SMA's own certificate** — put `cert.pem` and `key.pem` in `deploy/caddy/certs`, set
  `SITE_ADDRESS=https://epermit.sma.ac.ae` and `TLS_SETTING=tls /certs/cert.pem /certs/key.pem`.
  If it is issued by SMA's internal certificate authority, also put `ca.pem` there and set
  `NODE_EXTRA_CA_CERTS=/certs/ca.pem` (Option B).
- **Behind SMA's HTTPS load balancer** — `SITE_ADDRESS=http://epermit.sma.ac.ae`; the load balancer
  forwards to port 80. Keep `https://` in the URLs (`SITE_URL`, `SUPABASE_PUBLIC_URL`, …).

After changing the host name or URLs, rebuild the app: `docker compose up -d --build app`.

## Email

The portal sends email itself (submission alerts, approvals with the signed PDF, rejections,
password resets, team invitations). The first service filled in under "Email sending" in `.env`
is used:

1. **Microsoft 365 with OAuth** — `M365_TENANT_ID`, `M365_CLIENT_ID`, `M365_CLIENT_SECRET`,
   `M365_SENDER`. Needs an Entra ID app registration with the Microsoft Graph `Mail.Send`
   application permission, limited to the sender mailbox (see the separate IT request document).
   Mail goes out through `https://graph.microsoft.com` (outbound HTTPS only).
2. **Gmail** — `GMAIL_USER`, `GMAIL_APP_PASSWORD`.
3. **Resend** — `RESEND_API_KEY`, `EMAIL_FROM`.

Test from **Admin → My profile → Send test email**.

## Day-to-day

```bash
docker compose ps                         # status
docker compose logs -f app                # application log
docker compose restart app                # restart the application
git pull && docker compose up -d --build  # update to a new version of the code
```

**Backups (Option B)** — back up both the database and the files, e.g. nightly:

```bash
docker compose exec -T db pg_dump -U supabase_admin -d postgres -Fc > backup-$(date +%F).dump
tar czf files-$(date +%F).tgz deploy/supabase/volumes/storage
```

Keep `.env` safe as well: without it the stored data cannot be used.

## Source code layout

| Path | Contents |
|---|---|
| `app/` | Pages, server actions and API routes (Next.js App Router) |
| `components/` | Interface components and forms |
| `lib/` | Business logic: forms, PDF generation, email, permissions, storage |
| `supabase/migrations/` | Database schema (applied automatically by `epermit-migrate`) |
| `public/` | Logo, favicon and other static files |
| `Dockerfile` | Builds the application image |
| `docker-compose.yml` | Option B — complete system |
| `docker-compose.app-only.yml` | Option A — website only |
| `deploy/caddy/` | Proxy configuration and certificate folder |
| `deploy/supabase/` | Official Supabase self-hosting files (Apache 2.0, see `NOTICE.md`) |

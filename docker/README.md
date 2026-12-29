# Run Osos with Docker

## Start

You need Docker with Compose, `openssl` and `jq`.

```sh
cp .env.example .env
sh utils/generate-keys.sh --update-env
sh utils/add-new-auth-keys.sh --update-env
sh run.sh start
```

In `.env`, set `SUPABASE_PUBLIC_URL`, `API_EXTERNAL_URL` and `SITE_URL` to your own address before you start. The dashboard is served at `SUPABASE_PUBLIC_URL`. `sh run.sh secrets` prints the login.

## Services

| Service     | What it does                                   |
| ----------- | ---------------------------------------------- |
| `studio`    | Dashboard, built from this repository          |
| `api-gw`    | Gateway in front of every other service        |
| `db`        | Postgres                                       |
| `auth`      | Sign-up, sign-in and sessions                  |
| `rest`      | API for your tables                            |
| `realtime`  | Live updates                                   |
| `storage`   | Files                                          |
| `imgproxy`  | Image resizing                                 |
| `functions` | Server functions                               |
| `meta`      | Database management for the dashboard          |
| `supavisor` | Connection pooling                             |

`CONFIG.md` lists every setting. `versions.md` lists the image versions.

## Keep data inside Oman

- Run this stack on a server in Oman, and keep backups there too.
- Add `docker-compose.egress.yml` to block outgoing traffic: `sh run.sh config add egress`.
- Email, SMS and social sign-in send personal data to the provider you choose. Pick providers that meet your obligations.

## Before production

- Replace every default password and key.
- Put HTTPS in front with `docker-compose.caddy.yml` or `docker-compose.nginx.yml`.
- Back up `volumes/db/data`, the `db-config` volume and your files, and practice a restore.

## Update

`sh update.sh --dry-run` shows what would change. `sh update.sh` applies it and keeps your own edits.

# Security

## Report a problem

Report it privately through the **Security** tab of this repository. Do not open a public issue.

Include what an attacker could do, the steps to repeat it, and the version or commit.

## Before you run Osos in production

- Change every password and key in `docker/.env`. The values in `.env.example` are public.
- Put the dashboard behind HTTPS and do not expose it to the open internet. It has one shared login, and anyone who signs in can run any SQL.
- Turn on row level security for every table that apps can reach.
- Block outgoing traffic you do not need. See `docker/docker-compose.egress.yml`.
- Keep `/mcp` closed unless you need it, and set an access token when you open it.

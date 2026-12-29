# About Osos

Osos (أسس) means "foundations". It is a backend platform designed to run on servers in Oman.

## What Osos adds

- **Data law page:** consent, requests with a 45-day countdown, breaches with a 72-hour countdown, the processing record, and a log of changes. Code: `apps/studio/data/data-law` and `apps/studio/components/interfaces/DataLaw`.
- **Agent access (MCP):** needs an access token, offers build tools only, and hides database error details. Policy: `apps/studio/lib/api/self-hosted/mcp-policy.ts`.
- **AI Assistant:** off until a model key is set.
- **No calls to outside services** from the dashboard by default.
- **Server functions** start with a bundled sign-in library instead of downloading one.
- **Outgoing traffic** can be blocked with `docker/docker-compose.egress.yml`.

## Names that must stay

Osos is a modified version of open-source software. These names come from it and are part of how the pieces talk to each other. Changing them stops sign-in, storage or client apps from working:

- published packages (`@supabase/*`) and container images (`supabase/*`)
- database roles and schemas (`supabase_admin`, `supabase_functions` and similar)
- settings read by the services (`SUPABASE_*`)
- the copyright notice in `LICENSE`, which the license requires

## The dashboard image

`docker-compose.yml` builds the dashboard from this repository. Do not replace it with a stock image: that one has no token check, so `/mcp` would be open to anyone.

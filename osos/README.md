# Osos (أسس)

Osos is a backend platform designed to run on servers in Oman, built on the open-source Supabase stack. The name means "foundations".

## What differs from Supabase

- **MCP** needs an access token, offers build tools only, and hides database error details. Policy: `apps/studio/lib/api/self-hosted/mcp-policy.ts`.
- **MCP tools that send text to Supabase** (docs search and feedback) are removed.
- **AI Assistant** is off until a model key is set, and its header button is hidden.
- **Studio** no longer contacts GitHub or the hosted edge function health check.
- **Edge functions** start with a bundled auth library instead of downloading one.
- **Outbound traffic** can be blocked with `docker/docker-compose.egress.yml`.
- **Brand**: name, titles, icons and logo files.

Internal names such as `supabase-js`, `supabase_admin`, schemas and `SUPABASE_*` variables stay the same. Renaming them would break client libraries and make security updates hard to merge. Logo files keep their `supabase-*` file names for the same reason: replace the contents, not the names.

## Studio image

`docker-compose.yml` builds Studio from this repository. Do not switch it back to `supabase/studio`: the stock image has no MCP token check, so `/mcp` would be open to anyone. Check this after every upstream merge and after running `docker/update.sh`.

## Getting updates from Supabase

This repository starts from a snapshot of `supabase/supabase` at `a999533493`, without its history. Link the snapshot to the original commit once per clone, then merge as usual:

```sh
git remote add upstream https://github.com/supabase/supabase.git
git fetch --filter=blob:none upstream master
git replace --graft "$(git rev-list --max-parents=0 HEAD)" "$(git rev-parse a999533493)^@"
git merge upstream/master
```

After each merge, search the changes for new outbound calls before release.

## License

The upstream code is Apache 2.0. Keep `LICENSE` and existing copyright notices, and mark changed files when you distribute them. The license does not include the Supabase name or logo.

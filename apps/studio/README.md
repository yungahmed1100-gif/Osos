# Osos dashboard

The dashboard and landing page for Osos. Built with [TanStack Start](https://tanstack.com/start), React and [Tailwind](https://tailwindcss.com/).

## Run it

Requires Node 26 and pnpm. From the repository root:

```bash
pnpm install
pnpm dev:studio
```

The dashboard needs the Osos services. Start them with the [Docker guide](../../docker/README.md), then put the matching values in `apps/studio/.env.local`.

## Test it

```bash
pnpm test:studio
pnpm typecheck
```

## Settings

Project settings live in `docker/.env`, not in the dashboard. Keep passwords and keys out of this repository.

For the AI Assistant, see [lib/ai/README.md](lib/ai/README.md).

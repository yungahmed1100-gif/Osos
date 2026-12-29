# Osos Monorepo

pnpm 12 + Turborepo monorepo. Requires Node 26 (see `.nvmrc`).

## Structure

| Directory              | Purpose                                                                  |
| ---------------------- | ------------------------------------------------------------------------ |
| `apps/studio`          | Osos Studio/Dashboard — has its own `apps/studio/AGENTS.md` (see below)  |
| `packages/ui`          | Shared UI components (shadcn/ui based) — `import { Button } from 'ui'`   |
| `packages/ui-patterns` | Composite components — subpath imports, e.g. `ui-patterns/AssistantChat` |
| `packages/common`      | Shared utils, telemetry constants, feature flags                         |
| `packages/api-types`   | Generated platform Management API types (deeply readonly)                |
| `packages/pg-meta`     | SQL builders for Postgres introspection (`SafeSqlFragment`)              |
| `packages/shared-data` | Static data: pricing, plans, regions, error codes                        |
| `e2e/studio`           | Playwright E2E tests                                                     |
| `docker`               | Self-hosted stack                                                        |
| `osos`                 | What Osos adds, and names that must stay                                 |

## Common Commands

```bash
pnpm dev:studio              # run Studio dev server → http://localhost:8082
pnpm test:studio             # Studio unit tests (vitest)
pnpm e2e                     # Studio E2E tests (playwright)
pnpm build --filter=studio   # build Studio
pnpm lint --filter=studio    # lint Studio
pnpm typecheck               # typecheck all packages
pnpm format                  # oxfmt write for {apps,packages} (check: pnpm format:check; other paths: pnpm exec oxfmt --check <paths>)
pnpm api:codegen             # platform Management API types → packages/api-types
```

## CI & Generated Files

Every PR runs typecheck, lint, format and dashboard tests (`.github/workflows/checks.yml`).

Never hand-edit generated files: `packages/api-types/types/**`, `**/routeTree.gen.ts`, `**/__generated__/**`.

## Conventions

- **UI & styling** — Import primitives from `'ui'` (`Button`, not raw `Button_Shadcn_`; check `packages/ui/index.tsx` first) and composed patterns from `'ui-patterns'`. Use Tailwind semantic tokens (`bg-muted`, `text-foreground-light`), never hardcoded colors.
- **Exports & language** — Named exports only (default exports only where a framework requires them; lint-enforced). Use U.S. English everywhere.
- **Public surfaces** — This repo is world-readable. Keep internal content out of code, comments, PRs, and issues: absolute production metrics (use percentages/ratios), internal vendor/legal/pricing/strategy detail, competitor names (protocol identifiers like user-agents are fine), private repo paths/symbols, and internal teammate names. Link Linear for internal context.
- **Comments** — Explain non-obvious _why_ (invariants, ordering constraints, or temporary workarounds with a Linear ticket ID) — never _what_, file headers, change/mock history, or scratchpad narration.
- **Dependencies & diff scope** — Use `"catalog:"` for shared workspace deps (add script tools to `devDependencies`, update the lockfile, remove unused deps). Keep diffs surgical: strip `console.log`s, isolate major dep bumps, and keep tooling version updates scoped to their own semantic boundary.

## Skills

`.agents/skills/` is the source of truth for conventions — load the relevant skill before working instead of guessing.

- `code-review` — read-only assessments and development-task readiness checks
- `copywriting` — any user-facing text, anywhere in the monorepo
- `react-hook-form` — writing or modifying any form code, anywhere in the monorepo
- `safe-sql-execution` — any code building or executing SQL against user databases or analytics logs
- `telemetry-standards` — PostHog events, `packages/common/telemetry-constants.ts`
- `api-types` — regenerating `packages/api-types` and verifying production OpenAPI drift
- `dev-toolbar-review` — `packages/dev-tools`, `packages/common/posthog-client.ts`, `packages/common/feature-flags.tsx`
- `turbo-scripts` — `package.json` scripts or `turbo.jsonc` tasks, `maybe-turbo`, caching, env

## Studio

Before working on anything in `apps/studio`, read `apps/studio/AGENTS.md` — it maps Studio tasks to skills and covers Studio architecture, principles, and repo-specific traps.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/studio/public/img/osos-dark.svg">
    <img alt="Osos" src="apps/studio/public/img/osos-light.svg" width="360">
  </picture>
</p>

Osos (أسس, "foundations") is a backend platform designed to run on servers in Oman: a Postgres database, sign-in, APIs, live updates, file storage and server functions, managed from one dashboard.

## What is where

| Folder        | What it holds                                                |
| ------------- | ------------------------------------------------------------ |
| `apps/studio` | The dashboard and the landing page                           |
| `packages`    | Code the dashboard shares: components, icons, database tools |
| `docker`      | Everything needed to run Osos on a server                    |
| `e2e/studio`  | Browser tests                                                |
| `osos`        | What makes Osos different, and how to maintain it            |

## Run Osos on a server

See [docker/README.md](./docker/README.md).

## Work on the dashboard

Requires Node 26 and pnpm.

```sh
pnpm install
pnpm dev:studio
```

Before sending a change:

```sh
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test:studio
```

## Data law tools

The dashboard has a Data law page for Oman's Personal Data Protection Law. It covers consent, requests from people, breaches, the processing record and a log of changes. The tools help you follow the law. They do not replace a lawyer.

## License

Apache 2.0. Osos is a modified version of open-source software. See [LICENSE](./LICENSE) for the original copyright notice.

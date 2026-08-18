# storeforge

White-label e-commerce template — one codebase, many standalone shops.
Next.js 15 (App Router) · React 19 · Prisma/PostgreSQL · Tailwind · Zod · Vitest.

A shop is defined entirely by data: `store.config.ts` (identity, theme,
payments, feature flags, chrome), `content/` (copy + images), and
`prisma/seed.ts` (catalog). All application code is CORE and shared.

## Quick start

```bash
npm install
cp .env.example .env      # fill DATABASE_URL (Docker quick-start inside)
npx prisma migrate dev    # applies migrations + seeds the sample shop
npm run dev               # http://localhost:3000
```

## Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` / `build` / `start` | Develop / production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` / `npm run test:coverage` | Vitest suite / with v8 coverage |
| `npm run db:migrate` / `db:seed` / `db:generate` / `db:push` | Prisma workflows |

## Forking this template

To launch a new store from this baseline, follow
**[docs/FORK_PLAYBOOK.md](docs/FORK_PLAYBOOK.md)** — the complete checklist:
which files a fork edits (and which it never touches), the launch command
sequence, the payment-gateway selection point, the ChatDaddy field, and the
pre-launch verification list. Work knowingly deferred from the baseline is
inventoried in [docs/reference/m4-deferred-ledger.md](docs/reference/m4-deferred-ledger.md).

## Documentation

- [docs/PROJECT_BLUEPRINT.md](docs/PROJECT_BLUEPRINT.md) — architecture and milestone blueprint.
- [content/README.md](content/README.md) — the content customization surface.

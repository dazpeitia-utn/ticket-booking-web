# Instructions for Claude

Follow [CONTRIBUTING.md](CONTRIBUTING.md). **Every meaningful change updates `CHANGELOG.md`,
`README.md` and `docs/architecture.md` in the same pull request.**

## Rules of the product

- The backend decides. Never show a seat as reserved, or an order as expired, before it says so.
- The live `/openapi.json` is the source of truth. After it changes, run `pnpm api:update`. Never
  edit `src/shared/api/schema.gen.ts`.
- Decide by the `code` of an error, never by its `message`.
- Only use the statuses of the schema. Never show simulated data as real.
- Every order goes through `mergeOrder` before it reaches the cache.
- One stream at most per tab.
- Passwords are never stored. The token only goes in `sessionStorage`: never in the code, the bundle, a
  log, a cache key or `localStorage`.
- The role of the session only chooses the screens. The backend decides what each user can do.

## Code

- Feature-Sliced Design: import only from lower layers, through the `index.ts` of the slice. Do not
  create empty slices.
- Texts for users are in Spanish (Argentina), in `src/shared/i18n/es-ar.ts`. Everything else is in
  English.
- Status is never shown by color alone.

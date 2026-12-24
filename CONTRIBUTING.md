# Contributing

1. Create a branch from `main`, such as `feat/slice-2-buyer-checkout`. Never commit to `main`.
2. Write commits as [Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`,
   `test:`, `docs:`, `chore:` or `refactor:`.
3. Open a small pull request about one thing. Fill in the template.

## Before you ask for a review

- [ ] `pnpm lint`, `pnpm steiger`, `pnpm typecheck` and `pnpm build` pass
- [ ] `pnpm test:unit` and `pnpm test:integration` pass, and cover the change
- [ ] `pnpm test:mutation` passes, if you changed a file listed in `stryker.config.mjs`
- [ ] `pnpm test:e2e:backend` passes, if you changed how the app books, pays or resolves failures
- [ ] `CHANGELOG.md` has an entry under `[Unreleased]`
- [ ] `README.md` and `docs/architecture.md` match the code, diagrams included
- [ ] Pull requests that change a screen have screenshots, also at phone width

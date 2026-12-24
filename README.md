# Ticket Booking Web

Web app for the [Kafka Ticketing](https://github.com/dazpeitia-utn/kafka-ticketing) backend, which
sells each seat exactly once while many users compete for it. The app follows each order live and
shows what the backend decides, never a guess.

> The demo has no login. Choosing a role arranges the screens and is **not** a security measure.

## Status

| Slice | Content                                                  | State   |
| ----- | -------------------------------------------------------- | ------- |
| 1     | App shell, API client, live order, roles, tests, CI      | Done    |
| 2     | Events, seat map, checkout, my tickets                   | Done    |
| Lab   | Concurrency Lab                                          | Done    |
| 3     | Organizer and operator screens                           | Planned |
| 4     | End-to-end tests against the backend, Docker, deployment | Planned |

Pages that do not exist yet say so in the app.

## Setup

You need the backend on `http://localhost:8000`, Node 24 and pnpm. Versions used: Node 24.24.0 and
pnpm 12.30.1.

```bash
brew install node@24 pnpm
export PATH="/opt/homebrew/opt/node@24/bin:$PATH"
pnpm install
cp .env.example .env
pnpm dev
```

Open `http://localhost:5173`. The backend only allows this address and port 3000, so
`127.0.0.1:5173` does not work.

| Variable          | Default                 | Meaning                                               |
| ----------------- | ----------------------- | ----------------------------------------------------- |
| `VITE_API_URL`    | `http://localhost:8000` | Address of the backend                                |
| `VITE_CURRENCY`   | `ARS`                   | Currency of the prices. The backend only stores cents |
| `VITE_ENABLE_LAB` | `false`                 | Shows the Concurrency Lab. `.env.example` turns it on |

Every `VITE_` value is public. The admin key is typed in the app and stays in the tab.

## Try it

1. Create an event in the backend: `docker compose exec api ticketing create-event "Summer Festival"`.
2. Open the app in two tabs. Enter as Ana in one and as Bruno in the other.
3. Choose the same seat in both and book it at the same time. Only one gets it.
4. Pay, and choose the result of the charge. The other tab sees the seat change by itself.

![Seat map after losing a seat](docs/screenshots/seat-map.png)

## Concurrency Lab

With `VITE_ENABLE_LAB=true`, `/lab` sends real bookings to the backend and checks its promises:

| Experiment                   | Requests                | What must happen                                  |
| ---------------------------- | ----------------------- | ------------------------------------------------- |
| Many people, one seat        | 2 to 100, one user each | One order gets the seat                           |
| One person repeats a request | 2 to 19, one key        | Every answer has the same order                   |
| One person, two seats        | 2, two keys             | The second is rejected with `ACTIVE_ORDER_EXISTS` |

It is a demonstration, not a load test: the browser only sends a few requests at the same time.
Keep it off in a public deployment, because every run holds or sells real seats.

![Result of an experiment](docs/screenshots/lab.png)

## Scripts

| Command                                   | What it does                                                        |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `pnpm dev`, `pnpm build`, `pnpm preview`  | Develop, build and try the build                                    |
| `pnpm lint`, `pnpm format`                | ESLint with the layer rules, and Prettier                           |
| `pnpm steiger`                            | Feature-Sliced Design rules                                         |
| `pnpm typecheck`                          | TypeScript                                                          |
| `pnpm test:unit`, `pnpm test:integration` | Vitest. Integration tests run the real routes against MSW           |
| `pnpm test:mutation`                      | Stryker on the core logic                                           |
| `pnpm test:e2e`                           | Playwright. Run `pnpm exec playwright install chromium` once before |
| `pnpm api:update`                         | Saves the live schema and generates its types                       |
| `pnpm api:check`                          | Checks that the types match the saved schema                        |

**Mutation testing** changes the code on purpose and expects a test to fail. It covers the API
errors, the stream parser, the waits, the merge of orders and seats, the
order follower, the purchase retries, the keyboard moves and the access rules. The build fails under a score of 90. The report is in `reports/mutation/index.html`, and CI uploads it.

## Architecture

React 19, strict TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, React Hook Form
and Zod, organized with Feature-Sliced Design. See [docs/architecture.md](docs/architecture.md).

## Deployment

Not deployed: the backend has no public address yet. The settings for Cloudflare Pages are ready:

- Build command `pnpm build`, output folder `dist` (`wrangler.jsonc`).
- Set `VITE_API_URL` before the build. It must use HTTPS.
- Add the address of the app to `API_CORS_ORIGINS` in the backend.
- `public/_headers` has the security headers. Limit `connect-src` to the address of the API.

## Troubleshooting

| Problem                                  | Cause                                                                                           |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| "No pudimos conectarnos con el servidor" | The backend is stopped, or the address of the app is not in `API_CORS_ORIGINS`                  |
| `Port 5173 is already in use`            | Another server uses it. The app does not take another port, because the backend would reject it |
| `node: command not found`                | Homebrew does not add `node@24` to `PATH`. See Setup                                            |
| An order is not in "Mis entradas"        | It is still in the queue. The backend lists it when it leaves                                   |
| An order is not found                    | It belongs to another buyer, or the browser data was cleared                                    |

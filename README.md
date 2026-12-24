# Ticket Booking Web

Web app for the [Kafka Ticketing](https://github.com/dazpeitia-utn/kafka-ticketing) backend, which
sells each seat exactly once while many users compete for it. The app follows each order live and
shows what the backend decides, never a guess.

It needs a version of the backend with accounts (`/v1/auth/login`). Older ones used the headers
`X-User-Id` and `X-Admin-Key`, which this app no longer sends.

## Status

| Slice | Content                                             | State   |
| ----- | --------------------------------------------------- | ------- |
| 1     | App shell, API client, live order, roles, tests, CI | Done    |
| 2     | Events, seat map, checkout, my tickets              | Done    |
| Lab   | Concurrency Lab                                     | Done    |
| 3     | Organizer and operator screens                      | Done    |
| 4     | End-to-end tests against the backend, Docker        | Done    |
| 5     | Accounts, sessions and roles                        | Done    |
| 6     | Public deployment, once the backend has an address  | Planned |

## What you can do

| Who         | Screens                                                                                                        |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| Anyone      | Find an event, see its seats live, log in, sign up or enter as a guest                                         |
| `BUYER`     | Choose a seat, pay before the time ends, see my tickets                                                        |
| `ORGANIZER` | The same, and create an event with a preview, see its occupancy and expected revenue                           |
| `OPERATOR`  | All of the above, see the state of the services, replay or discard failed messages, resolve payments in review |
| Anyone      | Run the Concurrency Lab, if it is on and the backend takes guests                                              |

The page "Cómo funciona" explains the flow in Spanish inside the app.

## Where to read more

| Question                                      | Where                                                                                             |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| What does each endpoint do?                   | Swagger UI, at `http://localhost:8000/docs` with the backend running                              |
| How does this app work inside?                | [docs/architecture.md](docs/architecture.md)                                                      |
| How do I run the backend?                     | [Its README](https://github.com/dazpeitia-utn/kafka-ticketing#quickstart)                         |
| What happens in a purchase, step by step?     | [Sequence diagrams](https://github.com/dazpeitia-utn/kafka-ticketing/blob/main/docs/sequences.md) |
| How do errors, payments and live status work? | [API guide](https://github.com/dazpeitia-utn/kafka-ticketing/blob/main/docs/api.md)               |
| How do I contribute?                          | [CONTRIBUTING.md](CONTRIBUTING.md)                                                                |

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

### With Docker

This needs neither Node nor pnpm:

```bash
docker compose up --build -d
```

It serves the production build on `http://localhost:5173`, so stop `pnpm dev` first. Stop it with
`docker compose down`. Vite writes the variables below in the bundle, so changing one needs a new
build.

### Variables

| Variable              | Default                 | Meaning                                               |
| --------------------- | ----------------------- | ----------------------------------------------------- |
| `VITE_API_URL`        | `http://localhost:8000` | Address of the backend                                |
| `VITE_CURRENCY`       | `ARS`                   | Currency of the prices. The backend only stores cents |
| `VITE_PROMETHEUS_URL` | `http://localhost:9090` | Link for operators                                    |
| `VITE_KAFKA_UI_URL`   | `http://localhost:8080` | Link for operators                                    |
| `VITE_ENABLE_LAB`     | `false`                 | Shows the Concurrency Lab. `.env.example` turns it on |

Every `VITE_` value is public. Users type their password in the app, which never stores it.

## Try it

1. Enter with the local operator, whose email and password are in the
   [README of the backend](https://github.com/dazpeitia-utn/kafka-ticketing#quickstart), and create an
   event in Organización.
2. Open the app in two more tabs. Enter as a guest in each one: every tab has its own session.
3. Choose the same seat in both and book it at the same time. Only one gets it.
4. Pay, and choose the result of the charge. The other tab sees the seat change by itself.

![Seat map after losing a seat](docs/screenshots/seat-map.png)

To see a failure, pay with the result "Sin respuesta del banco" or "Banco caído" and wait 40
seconds. Then resolve it in the tab of the operator.

![Payments in review](docs/screenshots/payment-reviews.png)

## Accounts

- Signing up always creates a `BUYER`. The other roles come from the backend, in its folder:

  ```bash
  docker compose exec api ticketing save-user org@example.com --role ORGANIZER
  ```

- A session lasts one hour and cannot be renewed. When it ends, the app asks to log in again without
  leaving the page, and an unfinished purchase continues.
- Guests need `API_DEMO_MODE` in the backend. They cannot log in again, so they lose their orders.
- There is no email verification or password recovery yet.

![Log in on a phone](docs/screenshots/login-phone.png)

## Concurrency Lab

With `VITE_ENABLE_LAB=true`, `/lab` sends real bookings to the backend and checks its promises:

| Experiment                   | Requests                 | What must happen                                  |
| ---------------------------- | ------------------------ | ------------------------------------------------- |
| Many people, one seat        | 2 to 100, one guest each | One order gets the seat                           |
| One person repeats a request | 2 to 19, one key         | Every answer has the same order                   |
| One person, two seats        | 2, two keys              | The second is rejected with `ACTIVE_ORDER_EXISTS` |

Each person is a new guest session. The backend limits how many an address can create in a minute: 30
by default, and 1000 in its Docker Compose. Over the limit, the lab waits as long as the backend asks.

It is a demonstration, not a load test: the browser only sends a few requests at the same time.
Keep it off in a public deployment, because every run holds or sells real seats.

![Result of an experiment](docs/screenshots/lab.png)

## Scripts

| Command                                   | What it does                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------- |
| `pnpm dev`, `pnpm build`, `pnpm preview`  | Develop, build and try the build                                                      |
| `pnpm lint`, `pnpm format`                | ESLint with the layer rules, and Prettier                                             |
| `pnpm steiger`                            | Feature-Sliced Design rules                                                           |
| `pnpm typecheck`                          | TypeScript                                                                            |
| `pnpm test:unit`, `pnpm test:integration` | Vitest. Integration tests run the real routes against MSW                             |
| `pnpm test:mutation`                      | Stryker on the core logic                                                             |
| `pnpm test:e2e`                           | Playwright without a backend. Run `pnpm exec playwright install chromium` once before |
| `pnpm test:e2e:backend`                   | Playwright with real purchases. See below                                             |
| `pnpm api:update`                         | Saves the live schema and generates its types                                         |
| `pnpm api:check`                          | Checks that the types match the saved schema                                          |

**Mutation testing** changes the code on purpose and expects a test to fail. It covers the API
errors, the stream parser, the waits, the merge of orders and seats, the order follower, the purchase retries, the guests of the lab, the keyboard moves and the access
rules. The build fails under a score of 90. The report is in `reports/mutation/index.html`, and CI uploads it.

**End-to-end tests** buy, pay and resolve failures against the running backend:

```bash
E2E_OPERATOR_PASSWORD=<password of operator@example.com> pnpm test:e2e:backend
```

- They create events called `E2E …` and leave them there, because the API cannot delete events.
- They take about 45 seconds: the backend retries a charge without an answer for 40.
- They log in as the operator only once, because the backend allows 10 logins for each account every 15
  minutes. `E2E_OPERATOR_EMAIL` changes the account.
- They use whatever serves port 5173 (`E2E_WEB_URL` changes it), or build the app if nothing does.
- In GitHub, start them by hand: **Actions → End-to-end tests → Run workflow**. That run builds the
  backend and the image of this app from scratch.

## Architecture

React 19, strict TypeScript, Vite, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, React Hook Form
and Zod, organized with Feature-Sliced Design. See [docs/architecture.md](docs/architecture.md).

## Deployment

Not deployed: the backend has no public address yet. The settings for Cloudflare Pages are ready:

- Build command `pnpm build`, output folder `dist` (`wrangler.jsonc`).
- Set `VITE_API_URL` before the build. It must use HTTPS.
- Add the address of the app to `API_CORS_ORIGINS` in the backend.
- `public/_headers` has the security headers, and `docker/nginx.conf` repeats them for the image. Limit
  `connect-src` to the address of the API in both.

## Troubleshooting

| Problem                                                        | Cause                                                                                           |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| "No pudimos conectarnos con el servidor"                       | The backend is stopped, or the address of the app is not in `API_CORS_ORIGINS`                  |
| `Port 5173 is already in use`                                  | Another server uses it. The app does not take another port, because the backend would reject it |
| `node: command not found`                                      | Homebrew does not add `node@24` to `PATH`. See Setup                                            |
| An order is not in "Mis entradas"                              | It is still in the queue. The backend lists it when it leaves                                   |
| An order is not found                                          | It belongs to another user, or to a guest whose session ended                                   |
| The app asks to log in after the backend restarts              | Without `API_TOKEN_SECRET`, each start of the backend ends every session                        |
| "Hubo demasiados intentos"                                     | The backend limits logins. The app shows how long to wait                                       |
| "El servidor respondió con un error (not_found)" when entering | The backend is older than its accounts. Update it and build it again                            |

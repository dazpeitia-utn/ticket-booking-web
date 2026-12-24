# Architecture

## Layers

Each layer imports only from the layers below it, and slices of one layer do not import each other.
ESLint and Steiger check it.

```mermaid
flowchart TD
    app["app: entry, router, guards"] --> pages["pages: home, log-in, events, event-seats, order, tickets, organizer, event-sales, operator, dead-letters, payment-reviews, lab, about, not-found"]
    pages --> widgets["widgets: app-header"]
    widgets --> features["features: book-seat, pay-order, run-experiment, create-event, resolve-dead-letter, resolve-payment-review, authenticate"]
    features --> entities["entities: event, seat, order, dead-letter, session"]
    entities --> shared["shared: api, config, i18n, lib, ui"]
    shared -->|HTTP and server-sent events| backend[(Kafka Ticketing API)]
```

| Data                         | Where it lives                                           |
| ---------------------------- | -------------------------------------------------------- |
| Purchases without an answer  | `localStorage`, one for each user and event              |
| Orders and other server data | TanStack Query cache                                     |
| Token, user and role         | Zustand, saved in `sessionStorage`. Each tab has its own |

## Booking a seat

The key is created once for each purchase and saved before the first request. The backend returns the
same order for the same key, so repeating is always safe.

```mermaid
sequenceDiagram
    actor Buyer
    participant App
    participant Storage as localStorage
    participant API
    Buyer->>App: book A-01
    App->>Storage: save the attempt and its key
    App->>API: POST booking (key)
    API--xApp: no answer, or 503
    Note over App: Waits 1, 2 and 4 s between 3 retries
    App->>API: POST booking (same key)
    API-->>App: 202, the same order
    App->>Storage: delete the attempt
    App-->>Buyer: order page
```

| Answer                     | What happens                                                 | Key      |
| -------------------------- | ------------------------------------------------------------ | -------- |
| `202`                      | Opens the order                                              | Finished |
| `409 seat_unavailable`     | Refreshes the map. After a lost answer, asks once more first | Finished |
| `429`                      | Waits for `Retry-After`, twice at most                       | Kept     |
| `503`, or no answer        | Three retries. Then the user repeats or leaves it            | Kept     |
| `401 unauthorized`         | Asks to log in. The same user continues the purchase         | Kept     |
| Reload during the purchase | Continues alone within 2 minutes. Later, asks first          | Kept     |

## Seat map

There is no live stream for seats, so the page asks for the map every 2.5 seconds, and stops while
the tab is hidden. `mergeSeats` compares versions seat by seat and keeps the same object for a seat
that did not change, so React only draws the others. The event list asks for the map of the cards on
screen every 30 seconds.

The map is a grid with one tab stop. A taken seat keeps the focus and only stops being selectable.
Changes are read aloud as one sentence for each refresh.

## Paying

The countdown uses the clock of the device, which can be wrong. At zero, the app asks for the order
every 2 seconds and only the answer decides: while the order is still `PENDING_PAYMENT`, the user can
pay. After any failed payment the app reads the order again, so paying twice shows its real status.

## Concurrency Lab

`run-experiment` has four parts: `planRequests` builds the bookings, `createGuests` opens a guest session
for each person, `runExperiment` sends and follows the bookings, and `judge` decides. Every session is
ready before the first booking, so the race is fair. If the backend limits the guests, the lab waits for
the longest `Retry-After` and creates the missing ones.

The guests are not the user of the page: each request brings its own token, and a guest that the
backend rejects does not end the session of the user. Bookings are never retried, because each answer
is a result, and the lab polls the orders: one stream for each would use every connection of the
browser.

`judge` looks for broken promises first, and they count even if some answers are missing. It only
says that a promise was kept with all the evidence: every request had a clear answer, every accepted
order was read and left the queue, and the seat map agrees. Otherwise the result is inconclusive.

The lab keeps its orders in the state of the page and never writes them in the shared cache.

## Organizer

`POST /v1/admin/events` has no idempotency key, so the app never repeats it. After a lost answer it
says that the event may exist, and refreshes the list.

The backend has no sales report. `summarizeSales` adds up the prices of the seat map, which refreshes
every 5 seconds.

## Failed messages and payments in review

A charge with an unknown result leaves a failed message and an order in `PAYMENT_REVIEW`. They are
resolved separately.

```mermaid
flowchart TD
    fail[Charge without a clear result] --> retry[Retry topics]
    retry -->|Works| confirmed[CONFIRMED, seat sold]
    retry -->|Out of retries| review[Failed message, order in PAYMENT_REVIEW, seat held]
    review -->|Replay the message| retry
    review -->|Discard the message| still[Order still in review, seat still held]
    still --> manual{Is there a charge?}
    review --> manual
    manual -->|Confirm, with its reference| confirmed
    manual -->|Cancel| failed[PAYMENT_FAILED, seat free]
```

- Every action explains its effect and asks for confirmation. The list refreshes after any answer.
- `409` and `404` mean that somebody else was faster. The app says so and closes the dialog.
- The buyer sees the result a moment later, because the backend reads orders from Redis.
- `GET /ready` answers `503` with the same body when a service is down, so that is data, not an
  error. Without an answer, the app shows "Sin datos" instead of the last state.
- React writes the payload of a message as text, so it cannot add HTML to the page.

## Following an order

`followOrder` is plain TypeScript without React, so its tests control the time. `useLiveOrder`
connects it to the cache.

```mermaid
stateDiagram-v2
    [*] --> connecting
    connecting --> live: first message
    connecting --> reconnecting: stream failed
    live --> reconnecting: closed early, or 45 s of silence
    reconnecting --> live: first message
    reconnecting --> polling: 4 reconnections failed
    polling --> live: stream works again (one try every 30 s)
    polling --> offline: poll failed
    offline --> polling: poll worked
    offline --> live: stream works again
    live --> paused: tab hidden
    paused --> connecting: tab visible
    live --> closed: final status, or 404
    polling --> closed: final status, or 404
    paused --> closed: final status, or 404
    closed --> [*]
```

Any state except `closed` moves to `paused` when the tab is hidden.

| Situation                                          | Poll the order every |
| -------------------------------------------------- | -------------------- |
| `QUEUED`, because the stream has no queue position | 2 s                  |
| `polling` or `offline`                             | 3 s                  |
| `paused`                                           | 15 s                 |

- Reconnections wait about 1, 2, 4 and 8 seconds, with 25% of randomness.
- A stream that lasted 10 seconds resets the count of failures. Without this limit, a server that
  closes after the first message would be called every second.
- The backend writes a comment every 15 seconds, so 45 without a byte means a dead connection.
- Hidden tabs close the stream because local browsers have about 6 connections for the whole
  backend, shared by every tab.

```mermaid
sequenceDiagram
    participant Page
    participant Follower
    participant API
    Page->>API: GET order
    API-->>Page: QUEUED, position 4
    Page->>Follower: start
    Follower->>API: GET stream
    API-->>Follower: current order, then every change
    loop every 2 s while QUEUED
        Follower->>API: GET order
        API-->>Follower: queue position
    end
    API--xFollower: connection lost
    Follower->>API: GET stream (after 1, 2, 4 and 8 s)
    Note over Follower,API: If they all fail, GET order every 3 s
    API-->>Follower: CONFIRMED
    Follower-->>Page: closed
```

## Merging versions

The stream, the polling and the payment can answer out of order. `mergeOrder` decides what stays.

```mermaid
flowchart TD
    incoming[Order arrives] --> same{Same order on screen?}
    same -->|No| take[Use the new one]
    same -->|Yes| version{Its version}
    version -->|Higher| take
    version -->|Lower| ignore[Ignore it]
    version -->|Equal| keep[Use it, and keep the queue position if it has none]
```

## Errors

- `ApiError`: the backend answered. It has the `code`, the invalid fields and the seconds to wait.
- `ConnectionError`: no answer in 10 seconds, so the result is unknown.
- Reads are repeated twice after a `ConnectionError` or a `5xx`.

## Sessions and access

The backend returns a token, the user and the role. `entities/session` keeps them, and gives the token
to the client of `shared/api`, which cannot import a higher layer.

| Client       | Used for                                    | Sends the token                             |
| ------------ | ------------------------------------------- | ------------------------------------------- |
| `api`        | Events, seats, state, log in and sign up    | Never. It also avoids a CORS preflight      |
| `userApi`    | Bookings, orders, `/v1/auth/me` and `admin` | Yes, or the one that the request brings     |
| `openStream` | The live stream                             | Yes. `EventSource` cannot, so it uses fetch |

```mermaid
flowchart TD
    open[Open a page] --> public{Public?}
    public -->|Yes| show[Show it]
    public -->|No| session{Session?}
    session -->|No| login[Log in form, same address]
    login --> session
    session -->|Yes| role{Role is enough?}
    role -->|No| other[Offer another account]
    role -->|Yes| show
    show -->|401 unauthorized for the current token| ended[Forget the session]
    ended --> login
```

- `AccessGate` only chooses what to show. The backend checks the token in every request, and the stored
  role in every request of `/v1/admin`.
- Only the backend ends a session: the clock of the device can be wrong, so the app does not look at
  `expires_at` for this. When it opens, it asks `GET /v1/auth/me` whether a saved token still works.
- A late `401` for an old token is ignored, so it cannot end a newer session.
- `401 invalid_credentials` is a wrong password, not the end of a session.
- When the user changes, `forgetUserData` removes every query from the cache except events and seats.
- A login is not a mutation of TanStack Query, which would keep the password in its cache.
- After logging in at `/login`, the way back comes from the state of the history. It is not in the
  address, so a link from outside cannot choose it.
- After `429`, the form stays disabled for the seconds of `Retry-After`.
- After `403 demo_mode_disabled`, the guest button goes away until the page reloads. The backend has no
  other way to say that it takes no guests.

`sessionStorage` can be read by any script of the page, so an injected script could take the token. The
content security policy only allows scripts of the app, and the token lasts one hour. An `HttpOnly`
cookie would be safer, but the backend does not offer one.

## What the backend does

Checked in the backend code on 2026-12-24:

- **Discarding a failed message** only changes the message. The order stays in `PAYMENT_REVIEW` and
  the seat stays `HELD`. The expiration worker only releases orders in `PENDING_PAYMENT`, and a
  discarded message cannot be replayed, so an operator has to confirm or cancel the order.
- **Payment results** depend on `PAYMENT_DECLINE_RATE`, `PAYMENT_UNAVAILABLE_RATE` and
  `PAYMENT_TIMEOUT_RATE`, from 0 to 1, in the payment worker. With `API_DEMO_MODE`, the payment also
  accepts a `scenario`.

## Tests

| Level       | What runs                       | What it proves                                         |
| ----------- | ------------------------------- | ------------------------------------------------------ |
| Unit        | One module                      | The rules: merging, retries, verdicts                  |
| Mutation    | Unit tests against changed code | The unit tests notice a mistake                        |
| Integration | The real routes against MSW     | Every answer of the backend, including rare failures   |
| Smoke       | A browser, without a backend    | The build starts, and fits a phone                     |
| End to end  | A browser and the real backend  | Both sides agree about bookings, payments and failures |

End-to-end tests are not part of the checks of a pull request, because they start the whole backend.
Each test creates its own event and its own guests, so they run at the same time. The operator logs in
once, in `operator.setup.ts`, and the tests share that session. Its password comes from
`E2E_OPERATOR_PASSWORD`, and the workflow creates a new one for each run.

# Architecture

## Layers

Each layer imports only from the layers below it, and slices of one layer do not import each other.
ESLint and Steiger check it.

```mermaid
flowchart TD
    app["app: entry, router, guards"] --> pages["pages: home, order, about, coming-soon, not-found"]
    pages --> widgets["widgets: app-header"]
    widgets --> features["features: switch-role, enter-admin-key"]
    features --> entities["entities: order, session"]
    entities --> shared["shared: api, config, i18n, lib, ui"]
    shared -->|HTTP and server-sent events| backend[(Kafka Ticketing API)]
```

| Data                         | Where it lives                                           |
| ---------------------------- | -------------------------------------------------------- |
| Orders and other server data | TanStack Query cache                                     |
| Role, buyer and admin key    | Zustand, saved in `sessionStorage`. Each tab has its own |
| Ids of the demo buyers       | `localStorage`, shared by the tabs                       |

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

## Access

`AccessGate` shows a page, an offer to switch role, or the form for the admin key. The app checks the
key by asking for one failed message, because the backend has no endpoint for it. This only guides
the demo: the backend trusts any `X-User-Id`.

## What the backend does

Checked in the backend code on 2026-12-23:

- **Discarding a failed message** only changes the message. The order stays in `PAYMENT_REVIEW` and
  the seat stays `HELD`. The expiration worker only releases orders in `PENDING_PAYMENT`, and a
  discarded message cannot be replayed, so it takes manual work to release the seat.
- **Payment results** depend on `PAYMENT_DECLINE_RATE`, `PAYMENT_UNAVAILABLE_RATE` and
  `PAYMENT_TIMEOUT_RATE`, from 0 to 1, in the payment worker. With `API_DEMO_MODE`, the payment also
  accepts a `scenario`.

Booking with an idempotency key and handling failed messages get their diagrams with their slices.

# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Organizer screens: create an event with a preview, and see its occupancy and expected revenue.
- Operator screens: state of the services, failed messages and payments in review.
- Concurrency Lab, behind `VITE_ENABLE_LAB`: three experiments with real bookings and a verdict.
- Event list with search by name and availability of the events on screen.
- Seat map with keyboard use, a legend, and the changes made by other people.
- Booking that keeps its idempotency key through retries and reloads, and waits when the backend asks.
- Checkout with a countdown, payment, a choice of result for the demo, and the changes received.
- My tickets, with the id and the idempotency key of each order.
- App shell with a role for each tab, route guards and a page that explains the demo.
- Typed API client generated from a saved copy of the backend schema.
- Order page that follows an order live, reconnects, falls back to polling and pauses in hidden tabs.
- Unit, integration and mutation tests, a Playwright smoke test, and continuous integration.
- End-to-end tests against the real backend, and a workflow to run them by hand.
- Docker image that serves the app without root and with the security headers.
- Settings for Cloudflare Pages, not deployed yet.

### Security

- The admin key is typed by the user, stays in the tab and can be forgotten at any time.

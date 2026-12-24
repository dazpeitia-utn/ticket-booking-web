# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- App shell with a role for each tab, route guards and a page that explains the demo.
- Typed API client generated from a saved copy of the backend schema.
- Order page that follows an order live, reconnects, falls back to polling and pauses in hidden tabs.
- Unit, integration and mutation tests, a Playwright smoke test, and continuous integration.
- Settings for Cloudflare Pages, not deployed yet.

### Security

- The admin key is typed by the user, stays in the tab and can be forgotten at any time.

import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

import { loggedOut, useSessionStore } from '@/entities/session';

import { server } from './server';

window.scrollTo = () => undefined;

// jsdom has no layout, so everything counts as visible.
window.IntersectionObserver = class {
  readonly root = null;
  readonly rootMargin = '';
  readonly scrollMargin = '';
  readonly thresholds = [];
  readonly #onChange: IntersectionObserverCallback;
  constructor(onChange: IntersectionObserverCallback) {
    this.#onChange = onChange;
  }
  observe(target: Element) {
    this.#onChange([{ isIntersecting: true, target } as IntersectionObserverEntry], this);
  }
  unobserve = () => undefined;
  disconnect = () => undefined;
  takeRecords = () => [];
};

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  server.resetHandlers();
  useSessionStore.setState(loggedOut);
  localStorage.clear();
  sessionStorage.clear();
});
afterAll(() => server.close());

import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

import { emptySession, useSession } from '@/entities/session';

import { server } from './server';

window.scrollTo = () => undefined;

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  server.resetHandlers();
  useSession.setState(emptySession);
  localStorage.clear();
  sessionStorage.clear();
});
afterAll(() => server.close());

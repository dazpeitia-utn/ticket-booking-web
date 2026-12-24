import './styles.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';

import { checkSession } from '@/entities/session';

import { createQueryClient } from './query-client';
import { routeTree } from './router/route-tree';

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element');

// The token may have expired while the tab was closed or asleep.
void checkSession();

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={createBrowserRouter(routeTree)} />
    </QueryClientProvider>
  </StrictMode>,
);

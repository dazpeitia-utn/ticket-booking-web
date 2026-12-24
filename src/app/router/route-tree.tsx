import { Outlet, type RouteObject } from 'react-router';

import { AboutPage } from '@/pages/about';
import { ComingSoonPage } from '@/pages/coming-soon';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { env, routes } from '@/shared/config';
import { texts } from '@/shared/i18n';

import { AccessGate } from './access-gate';
import { CrashPage } from './crash-page';
import { RootLayout } from './root-layout';

export const routeTree: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <CrashPage />,
    HydrateFallback: () => <p role="status">{texts.app.loading}</p>,
    children: [
      { path: routes.home, element: <HomePage /> },
      { path: routes.about, element: <AboutPage /> },
      {
        element: (
          <AccessGate role="buyer">
            <Outlet />
          </AccessGate>
        ),
        // Each page loads when it is needed.
        children: [
          {
            path: routes.events,
            lazy: async () => ({ Component: (await import('@/pages/events')).EventsPage }),
          },
          {
            path: routes.event(':eventId'),
            lazy: async () => ({ Component: (await import('@/pages/event-seats')).EventSeatsPage }),
          },
          {
            path: routes.order(':orderId'),
            lazy: async () => ({ Component: (await import('@/pages/order')).OrderPage }),
          },
          {
            path: routes.tickets,
            lazy: async () => ({ Component: (await import('@/pages/tickets')).TicketsPage }),
          },
        ],
      },
      {
        path: routes.organizer,
        element: (
          <AccessGate role="organizer" needsAdminKey>
            <ComingSoonPage screen={texts.nav.organizer} />
          </AccessGate>
        ),
      },
      {
        path: routes.operator,
        element: (
          <AccessGate role="operator">
            <ComingSoonPage screen={texts.nav.operator} />
          </AccessGate>
        ),
      },
      {
        path: routes.deadLetters,
        element: (
          <AccessGate role="operator" needsAdminKey>
            <ComingSoonPage screen={texts.nav.deadLetters} />
          </AccessGate>
        ),
      },
      ...(env.isLabEnabled
        ? [
            {
              path: routes.lab,
              lazy: async () => ({ Component: (await import('@/pages/lab')).LabPage }),
            },
          ]
        : []),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

import { Outlet, type RouteObject } from 'react-router';

import { AboutPage } from '@/pages/about';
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
        element: (
          <AccessGate role="organizer" needsAdminKey>
            <Outlet />
          </AccessGate>
        ),
        children: [
          {
            path: routes.organizer,
            lazy: async () => ({ Component: (await import('@/pages/organizer')).OrganizerPage }),
          },
        ],
      },
      {
        element: (
          <AccessGate role="organizer">
            <Outlet />
          </AccessGate>
        ),
        children: [
          {
            path: routes.eventSales(':eventId'),
            lazy: async () => ({ Component: (await import('@/pages/event-sales')).EventSalesPage }),
          },
        ],
      },
      {
        element: (
          <AccessGate role="operator">
            <Outlet />
          </AccessGate>
        ),
        children: [
          {
            path: routes.operator,
            lazy: async () => ({ Component: (await import('@/pages/operator')).OperatorPage }),
          },
        ],
      },
      {
        element: (
          <AccessGate role="operator" needsAdminKey>
            <Outlet />
          </AccessGate>
        ),
        children: [
          {
            path: routes.deadLetters,
            lazy: async () => ({
              Component: (await import('@/pages/dead-letters')).DeadLettersPage,
            }),
          },
          {
            path: routes.paymentReviews,
            lazy: async () => ({
              Component: (await import('@/pages/payment-reviews')).PaymentReviewsPage,
            }),
          },
        ],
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

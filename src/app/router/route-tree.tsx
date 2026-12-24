import type { RouteObject } from 'react-router';

import { AboutPage } from '@/pages/about';
import { HomePage } from '@/pages/home';
import { LogInPage, SignUpPage } from '@/pages/log-in';
import { NotFoundPage } from '@/pages/not-found';
import { env, routes } from '@/shared/config';
import { texts } from '@/shared/i18n';

import { AccessGate, EntryGate } from './access-gate';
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
        element: <EntryGate />,
        children: [
          { path: routes.logIn, element: <LogInPage /> },
          { path: routes.signUp, element: <SignUpPage /> },
        ],
      },
      // Each page below loads when it is needed. Events and seats are public.
      {
        path: routes.events,
        lazy: async () => ({ Component: (await import('@/pages/events')).EventsPage }),
      },
      {
        path: routes.event(':eventId'),
        lazy: async () => ({ Component: (await import('@/pages/event-seats')).EventSeatsPage }),
      },
      {
        element: <AccessGate area="buyer" />,
        children: [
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
        element: <AccessGate area="organizer" />,
        children: [
          {
            path: routes.organizer,
            lazy: async () => ({ Component: (await import('@/pages/organizer')).OrganizerPage }),
          },
          {
            path: routes.eventSales(':eventId'),
            lazy: async () => ({ Component: (await import('@/pages/event-sales')).EventSalesPage }),
          },
        ],
      },
      {
        element: <AccessGate area="operator" />,
        children: [
          {
            path: routes.operator,
            lazy: async () => ({ Component: (await import('@/pages/operator')).OperatorPage }),
          },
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

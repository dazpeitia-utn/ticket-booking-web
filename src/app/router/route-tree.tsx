import type { RouteObject } from 'react-router';

import { AboutPage } from '@/pages/about';
import { ComingSoonPage } from '@/pages/coming-soon';
import { HomePage } from '@/pages/home';
import { NotFoundPage } from '@/pages/not-found';
import { OrderPage } from '@/pages/order';
import { routes } from '@/shared/config';
import { texts } from '@/shared/i18n';

import { AccessGate } from './access-gate';
import { CrashPage } from './crash-page';
import { RootLayout } from './root-layout';

export const routeTree: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <CrashPage />,
    children: [
      { path: routes.home, element: <HomePage /> },
      { path: routes.about, element: <AboutPage /> },
      {
        path: routes.events,
        element: (
          <AccessGate role="buyer">
            <ComingSoonPage screen={texts.nav.events} />
          </AccessGate>
        ),
      },
      {
        path: routes.tickets,
        element: (
          <AccessGate role="buyer">
            <ComingSoonPage screen={texts.nav.tickets} />
          </AccessGate>
        ),
      },
      {
        path: routes.order(':orderId'),
        element: (
          <AccessGate role="buyer">
            <OrderPage />
          </AccessGate>
        ),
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
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

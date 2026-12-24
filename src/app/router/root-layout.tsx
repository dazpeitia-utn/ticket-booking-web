import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation } from 'react-router';

import { texts } from '@/shared/i18n';
import { AppHeader } from '@/widgets/app-header';

export function RootLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const lastPath = useRef(pathname);

  // A new page starts from its content, as if the browser had loaded it.
  useEffect(() => {
    if (lastPath.current !== pathname) mainRef.current?.focus({ preventScroll: true });
    lastPath.current = pathname;
  }, [pathname]);

  return (
    <>
      <a
        href="#content"
        className="absolute left-2 z-10 -translate-y-full rounded-md bg-card px-4 py-2 focus:translate-y-2"
      >
        {texts.app.skipToContent}
      </a>
      <AppHeader />
      <main
        ref={mainRef}
        id="content"
        tabIndex={-1}
        className="mx-auto max-w-6xl px-4 py-4 outline-none"
      >
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  );
}

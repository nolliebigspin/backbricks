import {
  createRouter,
  createMemoryHistory,
  createRootRoute,
  RouterContextProvider,
} from '@tanstack/react-router';
import { useState, type ReactNode } from 'react';

/** Keep navigation local when rendering a single dashboard panel. */
export function TestRouter({ children }: { children: ReactNode }) {
  const [router] = useState(() =>
    createRouter({
      routeTree: createRootRoute(),
      history: createMemoryHistory({ initialEntries: ['/'] }),
    }),
  );
  return <RouterContextProvider router={router}>{children}</RouterContextProvider>;
}

import { createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';
import { Home } from './pages/Home';

export type DashboardSearch = {
  line?: string;
  stop?: string;
  alertsLine?: string;
  trip?: string;
  focusLine?: boolean;
};

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  component: Home,
  validateSearch: (search: Record<string, unknown>): DashboardSearch => ({
    line: typeof search.line === 'string' ? search.line : undefined,
    stop: typeof search.stop === 'string' ? search.stop : undefined,
    alertsLine: typeof search.alertsLine === 'string' ? search.alertsLine : undefined,
    trip: typeof search.trip === 'string' ? search.trip : undefined,
    focusLine: search.focusLine === true || search.focusLine === 'true' ? true : undefined,
  }),
});

const routeTree = rootRoute.addChildren([indexRoute]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}

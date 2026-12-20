import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ErrorPage } from './ErrorPage';
import { PassErrorUp } from './PassErrorUp';

/** Builds a router like the app's: a root with a header and the crash page, and a page that throws. */
const renderCrashingPage = () => {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <header>App header</header>
        <Outlet />
      </>
    ),
    errorComponent: ErrorPage,
  });

  const crashingRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => {
      throw new Error('Disk on fire');
    },
  });

  const router = createRouter({
    routeTree: rootRoute.addChildren([crashingRoute]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    defaultErrorComponent: PassErrorUp,
  });

  render(<RouterProvider router={router} />);
};

describe('PassErrorUp', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lets a page’s error reach the root’s crash page, which replaces the header', async () => {
    // React logs every error a boundary catches.
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    renderCrashingPage();

    expect(
      await screen.findByRole('heading', { name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('App header')).not.toBeInTheDocument();
  });
});

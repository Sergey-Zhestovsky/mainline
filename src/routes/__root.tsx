import { createRootRoute, Outlet } from '@tanstack/react-router';

import { AppHeader } from '@/components/AppHeader/AppHeader';
import { ErrorPage } from '@/components/ErrorPage/ErrorPage';
import { NotFoundPage } from '@/components/NotFoundPage/NotFoundPage';
import { SettingsProvider } from '@/components/SettingsProvider/SettingsProvider';
import { StorageGate } from '@/components/StorageGate/StorageGate';
import { useSessionDiscardNotice } from '@/hooks/useSessionDiscardNotice';
import { useUnreadableChaptersNotice } from '@/hooks/useUnreadableChaptersNotice';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

export const Route = createRootRoute({
  component: RootLayout,
  errorComponent: ErrorPage,
  notFoundComponent: NotFoundPage,
});

function RootLayout() {
  return (
    <StorageGate>
      <SettingsProvider>
        <ToastProvider>
          <AppShell />
        </ToastProvider>
      </SettingsProvider>
    </StorageGate>
  );
}

function AppShell() {
  useSessionDiscardNotice();
  useUnreadableChaptersNotice();

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <Outlet />
      </main>
    </div>
  );
}

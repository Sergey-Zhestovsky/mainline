import { createRootRoute, Outlet } from '@tanstack/react-router';

import { AppHeader } from '@/components/AppHeader/AppHeader';
import { SettingsProvider } from '@/components/SettingsProvider/SettingsProvider';
import { StorageGate } from '@/components/StorageGate/StorageGate';
import { useSessionDiscardNotice } from '@/hooks/useSessionDiscardNotice';
import { useUnreadableChaptersNotice } from '@/hooks/useUnreadableChaptersNotice';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

export const Route = createRootRoute({
  component: RootLayout,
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
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

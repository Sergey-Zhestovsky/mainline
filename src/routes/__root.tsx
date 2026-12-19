import { createRootRoute, Outlet } from '@tanstack/react-router';

import { SettingsProvider } from '@/components/SettingsProvider/SettingsProvider';
import { StorageGate } from '@/components/StorageGate/StorageGate';
import { useSessionDiscardNotice } from '@/hooks/useSessionDiscardNotice';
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

/** The pages, with the notices that can show on any of them. */
function AppShell() {
  useSessionDiscardNotice();

  return (
    <main className="min-h-dvh px-6 py-8">
      <Outlet />
    </main>
  );
}

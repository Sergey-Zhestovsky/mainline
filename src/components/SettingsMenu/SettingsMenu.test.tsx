import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ERepositoryErrorCode, RepositoryError } from '@/data/errors';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';
import type { ISettings, TSettingsPatch } from '@/data/settings/settings.types';
import { SettingsContext } from '@/hooks/useSettings';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

import { SettingsMenu } from './SettingsMenu';

/** Renders the menu, opened, with settings that save through `setSettings`. */
const renderMenu = async (setSettings: (patch: TSettingsPatch) => Promise<ISettings>) => {
  render(
    <ToastProvider>
      <SettingsContext value={{ settings: DEFAULT_SETTINGS, setSettings }}>
        <SettingsMenu />
      </SettingsContext>
    </ToastProvider>,
  );

  await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
};

describe('SettingsMenu', () => {
  it('saves a changed setting', async () => {
    const setSettings = vi.fn((patch: TSettingsPatch) => {
      return Promise.resolve({ ...DEFAULT_SETTINGS, ...patch });
    });
    await renderMenu(setSettings);

    await userEvent.click(screen.getByRole('switch', { name: 'Sounds' }));

    expect(setSettings).toHaveBeenCalledWith({ sound: !DEFAULT_SETTINGS.sound });
  });

  it('shows a toast when a setting cannot be saved', async () => {
    const error = new RepositoryError(ERepositoryErrorCode.StorageFull, 'Storage is full');
    await renderMenu(() => Promise.reject(error));

    await userEvent.click(screen.getByRole('switch', { name: 'Sounds' }));

    expect(await screen.findByText('The setting could not be saved')).toBeInTheDocument();
    expect(screen.getByText('Site storage is full.')).toBeInTheDocument();
  });
});

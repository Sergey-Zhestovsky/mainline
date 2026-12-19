import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { database, settingsRepository } from '@/data/repositories';
import { useSettings } from '@/hooks/useSettings';

import { SettingsProvider } from './SettingsProvider';

/** Shows the reply delay the provider gives. */
function ReplyDelay() {
  const { settings } = useSettings();
  return <p>Delay {settings.replyDelayMs}</p>;
}

describe('SettingsProvider', () => {
  beforeEach(async () => {
    await database.meta.clear();
  });

  it('gives the stored settings, and follows changes to them', async () => {
    await settingsRepository.set({ replyDelayMs: 300 });

    render(
      <SettingsProvider>
        <ReplyDelay />
      </SettingsProvider>,
    );

    expect(await screen.findByText('Delay 300')).toBeInTheDocument();

    await act(() => settingsRepository.set({ replyDelayMs: 800 }));
    expect(await screen.findByText('Delay 800')).toBeInTheDocument();
  });
});

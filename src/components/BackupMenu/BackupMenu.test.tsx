import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { pgnParser } from '@/core/pgn/pgn-parser';
import { ETargetSide } from '@/core/training/types';
import { chapterRepository, database } from '@/data/repositories';
import { DEFAULT_SETTINGS } from '@/data/settings/settings.schema';
import type { ISettings } from '@/data/settings/settings.types';
import { SettingsContext } from '@/hooks/useSettings';
import { ToastProvider } from '@/ui/Toast/ToastProvider';

import { BackupMenu } from './BackupMenu';
import { BACKUP_FORMAT, BACKUP_VERSION } from './useBackup.schema';

const ITALIAN_PGN = '1. e4 e5 2. Nf3 Nc6 3. Bc4 *';

const BACKUP_TEXT = JSON.stringify({
  format: BACKUP_FORMAT,
  version: BACKUP_VERSION,
  chapters: [
    { name: 'Italian Game', side: 'white', pgn: ITALIAN_PGN },
    { name: 'Scotch Game', side: 'white', pgn: '1. e4 e5 2. Nf3 Nc6 3. d4 *' },
  ],
});

/** Renders the menu with the toasts it shows, and the user's settings as given. */
const renderMenu = (settings: ISettings = DEFAULT_SETTINGS) => {
  const rendered = render(
    <SettingsContext value={{ settings, setSettings: vi.fn() }}>
      <ToastProvider>
        <BackupMenu />
      </ToastProvider>
    </SettingsContext>,
  );
  const input = rendered.container.querySelector<HTMLInputElement>('input[type="file"]')!;
  return { ...rendered, input };
};

/** Writes a chapter row with no side, so it fails its schema. */
const writeCorruptChapter = async () => {
  await database.chapters.put({
    id: 'corrupt',
    name: 'Broken',
    nameKey: 'broken',
    pgn: ITALIAN_PGN,
    drillCount: 1,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt: 0,
    updatedAt: 0,
  } as never);
};

/** Lists the names of the stored chapters. */
const listNames = async () => {
  const { chapters } = await chapterRepository.list();
  return chapters.map((chapter) => chapter.name).toSorted();
};

describe('BackupMenu', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('turns Export backup off while there are no chapters', async () => {
    renderMenu();

    await userEvent.click(screen.getByRole('button', { name: 'Backup' }));

    const item = await screen.findByRole('menuitem', { name: 'Export backup' });
    expect(item).toHaveAttribute('aria-disabled', 'true');
  });

  it('turns Export backup on once there is a chapter', async () => {
    await chapterRepository.create({
      name: 'Old chapter',
      side: ETargetSide.Black,
      pgn: ITALIAN_PGN,
      drillCount: 1,
      lineKeys: [],
      preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    });
    renderMenu();

    await userEvent.click(screen.getByRole('button', { name: 'Backup' }));

    const item = await screen.findByRole('menuitem', { name: 'Export backup' });
    await waitFor(() => expect(item).not.toHaveAttribute('aria-disabled', 'true'));
  });

  it('asks before it replaces saved chapters, then restores the backup', async () => {
    await chapterRepository.create({
      name: 'Old chapter',
      side: ETargetSide.Black,
      pgn: ITALIAN_PGN,
      drillCount: 1,
      lineKeys: [],
      preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    });
    const { input } = renderMenu();

    await userEvent.upload(input, new File([BACKUP_TEXT], 'backup.json'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Replace your 1 chapter with 2 from the backup?',
    });
    expect(dialog).toHaveTextContent('This can’t be undone');
    expect(await listNames()).toEqual(['Old chapter']);

    await userEvent.click(screen.getByRole('button', { name: 'Replace' }));

    expect(await screen.findByText('Backup restored')).toBeInTheDocument();
    expect(await listNames()).toEqual(['Italian Game', 'Scotch Game']);
  });

  it('restores at once when there are no chapters to lose', async () => {
    const { input } = renderMenu();

    await userEvent.upload(input, new File([BACKUP_TEXT], 'backup.json'));

    expect(await screen.findByText('Backup restored')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(await listNames()).toEqual(['Italian Game', 'Scotch Game']);
  });

  it('asks first when chapters that could not be read would be deleted', async () => {
    await writeCorruptChapter();
    const { input } = renderMenu();

    await userEvent.upload(input, new File([BACKUP_TEXT], 'backup.json'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Restore 2 chapters from the backup?',
    });

    expect(dialog).toHaveTextContent('1 chapter that could not be read will be deleted.');
    expect(dialog).not.toHaveTextContent('Your settings will be replaced');
    expect(dialog).not.toHaveTextContent('This can’t be undone');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Replace' }));

    expect(await screen.findByText('Backup restored')).toBeInTheDocument();
  });

  it('asks first when changed settings would be replaced', async () => {
    const { input } = renderMenu({ ...DEFAULT_SETTINGS, sound: !DEFAULT_SETTINGS.sound });

    await userEvent.upload(input, new File([BACKUP_TEXT], 'backup.json'));

    const dialog = await screen.findByRole('alertdialog', {
      name: 'Restore 2 chapters from the backup?',
    });

    expect(dialog).toHaveTextContent('Your settings will be replaced by the ones in the backup.');
    expect(dialog).not.toHaveTextContent('could not be read');

    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    expect(await listNames()).toEqual([]);
  });

  it('says why a file cannot be restored, and changes nothing', async () => {
    const { input } = renderMenu();

    await userEvent.upload(input, new File(['{"chapters": []}'], 'notes.json'));

    expect(await screen.findByText('The backup can’t be restored')).toBeInTheDocument();
    expect(screen.getByText('This file is not a Mainline backup.')).toBeInTheDocument();
    expect(await listNames()).toEqual([]);
  });

  it('shows a toast and changes nothing when the PGN parser fails', async () => {
    vi.spyOn(pgnParser, 'processPgn').mockRejectedValue(new Error('The PGN worker stopped.'));
    const { input } = renderMenu();

    await userEvent.upload(input, new File([BACKUP_TEXT], 'backup.json'));

    expect(await screen.findByText('The backup could not be read')).toBeInTheDocument();
    expect(await listNames()).toEqual([]);
  });
});

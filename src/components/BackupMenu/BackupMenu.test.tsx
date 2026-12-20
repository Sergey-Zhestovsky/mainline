import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { ETargetSide } from '@/core/training/types';
import { chapterRepository, database } from '@/data/repositories';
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

/** Renders the menu with the toasts it shows. */
const renderMenu = () => {
  const rendered = render(
    <ToastProvider>
      <BackupMenu />
    </ToastProvider>,
  );
  const input = rendered.container.querySelector<HTMLInputElement>('input[type="file"]')!;
  return { ...rendered, input };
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

  it('asks before it replaces saved chapters, then restores the backup', async () => {
    await chapterRepository.create({
      name: 'Old chapter',
      side: ETargetSide.Black,
      pgn: ITALIAN_PGN,
      drillCount: 1,
      lineKeys: [],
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

  it('says why a file cannot be restored, and changes nothing', async () => {
    const { input } = renderMenu();

    await userEvent.upload(input, new File(['{"chapters": []}'], 'notes.json'));

    expect(await screen.findByText('The backup can’t be restored')).toBeInTheDocument();
    expect(screen.getByText('This file is not a Mainline backup.')).toBeInTheDocument();
    expect(await listNames()).toEqual([]);
  });
});

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { summarizePgn } from '@/core/pgn/pgn-summary';
import { ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { chapterRepository, database } from '@/data/repositories';

import { ChapterDrills } from './ChapterDrills';

const showToast = vi.fn();

// Starting a session opens Training, which needs a router. These tests don't start one.
vi.mock('@/hooks/useTrainingSession', () => ({
  useTrainingSession: () => ({ start: vi.fn(), end: vi.fn() }),
}));

vi.mock('@/ui/Toast/useToast', () => ({
  useToast: () => ({ show: showToast, close: vi.fn() }),
}));

/** Three lines: 1.e4 e5 2.Nf3, 1.e4 c5 2.Nf3 d6 and 1.e4 c5 2.c3. */
const PGN = '[Event "PRD example"]\n\n1. e4 e5 (1... c5 2. Nf3 (2. c3) 2... d6) 2. Nf3 *';

/** Saves a chapter with this PGN, as an import would. */
const createChapter = async (pgn = PGN): Promise<IChapterRecord> => {
  const result = await summarizePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return chapterRepository.create({
    name: 'Open games',
    side: ETargetSide.White,
    pgn,
    ...result.summary,
  });
};

/** Lists the drills of a PGN as SAN, one string per drill. */
const listLines = (pgn: string) => {
  const result = parsePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return result.drills.map((drill) => drill.plies.map((ply) => ply.san).join(' '));
};

describe('ChapterDrills', () => {
  beforeEach(async () => {
    showToast.mockReset();
    await database.chapters.clear();
  });

  it('lists each drill by its last moves, with its length and all its moves', async () => {
    render(<ChapterDrills chapter={await createChapter('1. e4 c5 2. Nf3 d6 3. d4 (3. c3) *')} />);

    const items = await screen.findAllByRole('listitem');

    expect(items).toHaveLength(2);
    expect(within(items[0]!).getByText('… 2.Nf3 d6 3.d4')).toBeInTheDocument();
    expect(items[0]).toHaveTextContent('3 moves');
    expect(within(items[0]!).getByText('1.e4 c5 2.Nf3 d6 3.d4')).toBeInTheDocument();
    expect(within(items[1]!).getByText('… 2.Nf3 d6 3.c3')).toBeInTheDocument();
  });

  it('counts the checked drills on Train and Learn selected, and selects all', async () => {
    render(<ChapterDrills chapter={await createChapter()} />);

    const train = await screen.findByRole('button', { name: 'Train selected' });
    expect(train).toBeDisabled();

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Select 1.e4 c5 2.c3' }));

    expect(screen.getByRole('button', { name: 'Train selected · 1' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Learn selected · 1' })).toBeEnabled();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all 3' }));

    expect(screen.getByRole('button', { name: 'Train selected · 3' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Deselect all 3' })).toBeChecked();
  });

  it("removes a drill's line from the chapter's PGN once confirmed", async () => {
    const chapter = await createChapter();
    render(<ChapterDrills chapter={chapter} />);

    await userEvent.click(
      await screen.findByRole('button', { name: 'More actions for 1.e4 c5 2.c3' }),
    );
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete drill…' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Delete this drill?' });
    expect(dialog).toHaveTextContent('Open games · 1.e4 c5 2.c3');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete drill' }));

    await waitFor(async () => {
      expect((await chapterRepository.get(chapter.id))?.drillCount).toBe(2);
    });
    const saved = await chapterRepository.get(chapter.id);
    expect(listLines(saved!.pgn)).toEqual(['e4 e5 Nf3', 'e4 c5 Nf3 d6']);
  });

  it("doesn't offer to delete a chapter's last drill", async () => {
    render(<ChapterDrills chapter={await createChapter('1. e4 e5 *')} />);

    await userEvent.click(await screen.findByRole('button', { name: 'More actions for 1.e4 e5' }));

    expect(await screen.findByRole('menuitem', { name: 'Delete drill…' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('shows why the drills could not be read', async () => {
    const chapter = { ...(await createChapter()), pgn: '1. e4 e5 2. Ke3 *' };

    render(<ChapterDrills chapter={chapter} />);

    expect(await screen.findByRole('alert')).toHaveTextContent('The drills could not be read');
  });
});

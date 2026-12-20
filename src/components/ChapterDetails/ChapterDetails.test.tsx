import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import 'fake-indexeddb/auto';

import { summarizePgn } from '@/core/pgn/pgn-summary';
import { ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { chapterRepository, database } from '@/data/repositories';

import { ChapterDetails } from './ChapterDetails';

const PGN = '[Event "Open games"]\n\n1. e4 e5 (1... c5) *';

/** Saves a chapter with this name and PGN, as an import would. */
const createChapter = async (name: string, pgn = PGN): Promise<IChapterRecord> => {
  const result = await summarizePgn(pgn);
  if (!result.ok) throw new Error(result.error.message);
  return chapterRepository.create({ name, side: ETargetSide.White, pgn, ...result.summary });
};

describe('ChapterDetails', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it("shows the chapter's title, side and PGN", async () => {
    const chapter = await createChapter('Open games');

    render(<ChapterDetails chapter={chapter} />);

    expect(screen.getByRole('heading', { name: 'Chapter details' })).toBeInTheDocument();
    expect(screen.getByText('Open games')).toBeInTheDocument();
    expect(screen.getByText('White')).toBeInTheDocument();
    expect(screen.getByText(/1\. e4 e5 \(1\.\.\. c5\)/)).toBeInTheDocument();
  });

  it('saves a new title, side and PGN, and rebuilds the drill count', async () => {
    const chapter = await createChapter('Open games');
    render(<ChapterDetails chapter={chapter} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), 'King pawn');
    await userEvent.click(screen.getByRole('button', { name: 'Both' }));
    await userEvent.clear(screen.getByLabelText('PGN'));
    await userEvent.type(screen.getByLabelText('PGN'), '1. e4 e5 2. Nf3 *');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument());
    expect(await chapterRepository.get(chapter.id)).toMatchObject({
      name: 'King pawn',
      side: ETargetSide.Both,
      pgn: '1. e4 e5 2. Nf3 *',
      drillCount: 1,
    });
  });

  it('shows why a PGN cannot be read and keeps the saved one', async () => {
    const chapter = await createChapter('Open games');
    render(<ChapterDetails chapter={chapter} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.clear(screen.getByLabelText('PGN'));
    await userEvent.type(screen.getByLabelText('PGN'), '1. e4 e5 2. Ke3 *');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText(/We couldn't read this PGN/)).toBeInTheDocument();
    expect(screen.queryByText(/Saving re-checks the PGN/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('PGN')).toHaveAttribute('aria-invalid', 'true');
    expect((await chapterRepository.get(chapter.id))?.pgn).toBe(PGN);
  });

  it('refuses a name another chapter has, but accepts its own', async () => {
    await createChapter('Sicilian');
    const chapter = await createChapter('Open games');
    render(<ChapterDetails chapter={chapter} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), 'sicilian');

    expect(await screen.findByText('Name already exists. Pick another name.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();

    await userEvent.clear(screen.getByLabelText('Title'));
    await userEvent.type(screen.getByLabelText('Title'), 'OPEN GAMES');

    await waitFor(() => expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled());
  });

  it('drops the changes on Cancel', async () => {
    const chapter = await createChapter('Open games');
    render(<ChapterDetails chapter={chapter} />);

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.type(screen.getByLabelText('Title'), ' 2');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('Open games')).toBeInTheDocument();
    expect((await chapterRepository.get(chapter.id))?.name).toBe('Open games');
  });
});

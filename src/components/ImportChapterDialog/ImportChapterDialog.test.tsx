import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import 'fake-indexeddb/auto';

import { parsePgn } from '@/core/pgn/pgn';
import { ETargetSide } from '@/core/training/types';
import { chapterRepository, database } from '@/data/repositories';
import { Button } from '@/ui/Button/Button';

import { ImportChapterDialog } from './ImportChapterDialog';

// Links need a router, which these tests don't set up. Here they are plain anchors.
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  Link: ({ children, target }: { children: ReactNode; target?: string }) => (
    <a target={target}>{children}</a>
  ),
}));

const NAJDORF_PGN = `[Event "Club game"]
[Opening "Sicilian Najdorf"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 (5... Nc6 6. Bg5) *`;

/** Renders the dialog's trigger and opens the dialog. */
const openDialog = async () => {
  render(<ImportChapterDialog trigger={<Button>Add chapter</Button>} />);
  await userEvent.click(screen.getByRole('button', { name: 'Add chapter' }));
  return screen.findByRole('dialog', { name: 'Import a PGN' });
};

/** Pastes the PGN into the dialog and reads it. */
const readPgn = async (pgn: string) => {
  // Pasted rather than typed: user-event reads "[" and "{" as key descriptors.
  await userEvent.click(screen.getByLabelText('PGN text'));
  await userEvent.paste(pgn);
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
};

describe('ImportChapterDialog', () => {
  beforeEach(async () => {
    await database.chapters.clear();
  });

  it('reads the PGN, names the chapter from its headers and saves it', async () => {
    await openDialog();
    await readPgn(NAJDORF_PGN);

    expect(await screen.findByText('2 drills found')).toBeInTheDocument();
    expect(screen.getByText('… 4.Nxd4 Nf6 5.Nc3 a6')).toBeInTheDocument();
    expect(screen.getByText('… 5.Nc3 Nc6 6.Bg5')).toBeInTheDocument();
    expect(screen.getByLabelText(/Chapter name/)).toHaveValue('Sicilian Najdorf');

    await userEvent.click(screen.getByRole('button', { name: 'Black' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save chapter' })).toBeEnabled());
    await userEvent.click(screen.getByRole('button', { name: 'Save chapter' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    const { chapters } = await chapterRepository.list();
    expect(chapters).toMatchObject([
      { name: 'Sicilian Najdorf', side: ETargetSide.Black, drillCount: 2 },
    ]);
  });

  it('shows why a PGN cannot be read, and reads it again after a fix', async () => {
    await openDialog();
    await readPgn('1. e4 e5 2. Ke3 *');

    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't read this PGN");
    expect(screen.getByLabelText('PGN text')).toHaveAttribute('aria-invalid', 'true');

    await userEvent.clear(screen.getByLabelText('PGN text'));
    await userEvent.paste('1. e4 e5 2. Nf3 *');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('1 drill found')).toBeInTheDocument();
  });

  it('refuses a name another chapter has, and lists chapters that hold the same lines', async () => {
    const parsed = parsePgn(NAJDORF_PGN);
    if (!parsed.ok) throw new Error('The test PGN should parse.');

    await chapterRepository.create({
      name: 'sicilian najdorf',
      side: ETargetSide.Black,
      pgn: NAJDORF_PGN,
      drillCount: parsed.drills.length,
      lineKeys: parsed.drills.map((drill) => drill.key),
      preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    });

    await openDialog();
    await readPgn(NAJDORF_PGN);

    expect(await screen.findByText('Name already exists. Pick another name.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save chapter' })).toBeDisabled();
    expect(screen.getByText('Possible duplicates')).toBeInTheDocument();
    expect(screen.getByText('100% of lines already saved')).toBeInTheDocument();
    expect(screen.getByText('sicilian najdorf')).toBeInTheDocument();
    expect(screen.getByText('View chapter').closest('a')).toHaveAttribute('target', '_blank');
  });

  it('shows a fifth drill instead of "and 1 more"', async () => {
    await openDialog();
    await readPgn('1. e4 (1. d4) (1. c4) (1. Nf3) (1. g3) *');
    await screen.findByText('5 drills found');

    expect(screen.getAllByText(/^1\./)).toHaveLength(5);
    expect(screen.queryByText(/ more$/)).not.toBeInTheDocument();
  });

  it('shows four drills and how many more there are', async () => {
    await openDialog();
    await readPgn('1. e4 (1. d4) (1. c4) (1. Nf3) (1. g3) (1. b3) *');
    await screen.findByText('6 drills found');

    expect(screen.getAllByText(/^1\./)).toHaveLength(4);
    expect(screen.getByText('and 2 more')).toBeInTheDocument();
  });

  it('reads a chosen file and shows its text', async () => {
    await openDialog();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;

    await userEvent.upload(input, new File([NAJDORF_PGN], 'najdorf.pgn'));

    expect(await screen.findByText('2 drills found')).toBeInTheDocument();
    expect(screen.getByLabelText(/Chapter name/)).toHaveValue('Sicilian Najdorf');
  });

  it('says when a chosen file cannot be opened', async () => {
    await openDialog();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File([NAJDORF_PGN], 'najdorf.pgn');
    // As when the file was moved or deleted after it was picked.
    Object.defineProperty(file, 'text', { value: () => Promise.reject(new Error('Gone.')) });

    await userEvent.upload(input, file);

    expect(await screen.findByRole('alert')).toHaveTextContent('The file could not be opened.');
    expect(screen.getByLabelText('PGN text')).toHaveValue('');
  });

  it('starts over each time it opens', async () => {
    await openDialog();
    await readPgn('1. e4 e5 *');
    await screen.findByText('1 drill found');

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Add chapter' }));

    expect(await screen.findByLabelText('PGN text')).toHaveValue('');
  });
});

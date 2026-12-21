import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ESessionOrder, ESessionType, ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { devicePrefsRepository } from '@/data/repositories';
import { Button } from '@/ui/Button/Button';

import { StartSessionProvider } from './StartSessionProvider';
import { StartSessionTrigger } from './StartSessionTrigger';
import type { IUseStartSessionResult } from './useStartSession';

const startSession: IUseStartSessionResult = {
  requestStart: vi.fn(() => Promise.resolve()),
  pendingStart: null,
  confirmStart: vi.fn(),
  cancelStart: vi.fn(),
};

vi.mock('./useStartSession', () => ({
  useStartSession: () => startSession,
}));

/** Builds a chapter row with the side and drill count the trigger reads. */
const createChapter = (
  side: ETargetSide,
  drillCount: number,
  name = 'Italian Game',
): IChapterRecord => {
  return {
    id: name,
    name,
    nameKey: name.toLowerCase(),
    side,
    pgn: '',
    drillCount,
    lineKeys: [],
    preview: { fen: '8/8/8/8/8/8/8/8', lastMove: null },
    createdAt: 0,
    updatedAt: 0,
  };
};

/** Renders a Train button for the chapter, as a page would. */
const renderTrain = (chapter: IChapterRecord, trigger = <Button>Train</Button>) => {
  return render(
    <StartSessionProvider>
      <StartSessionTrigger type={ESessionType.Train} chapters={[chapter]} trigger={trigger} />
    </StartSessionProvider>,
  );
};

describe('StartSessionProvider', () => {
  beforeEach(() => {
    vi.mocked(startSession.requestStart).mockClear();
    startSession.pendingStart = null;
    devicePrefsRepository.set('sessionOrder', ESessionOrder.Sequence);
  });

  it('starts at once when there is one drill and no side to pick', async () => {
    const chapter = createChapter(ETargetSide.White, 1);
    renderTrain(chapter);

    await userEvent.click(screen.getByRole('button', { name: 'Train' }));

    expect(startSession.requestStart).toHaveBeenCalledWith({
      type: ESessionType.Train,
      chapters: [chapter],
      order: ESessionOrder.Sequence,
      sidePick: ETargetSide.Both,
    });
  });

  it('asks for the order and side first, and remembers the order', async () => {
    renderTrain(createChapter(ETargetSide.Both, 5));

    await userEvent.click(screen.getByRole('button', { name: 'Train' }));
    expect(startSession.requestStart).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Shuffled' }));
    await userEvent.click(screen.getByRole('button', { name: 'Black' }));
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(startSession.requestStart).toHaveBeenCalledWith(
      expect.objectContaining({ order: ESessionOrder.Shuffle, sidePick: ETargetSide.Black }),
    );
    expect(devicePrefsRepository.get().sessionOrder).toBe(ESessionOrder.Shuffle);
  });

  it('asks only for the side when a Both chapter has one drill', async () => {
    renderTrain(createChapter(ETargetSide.Both, 1));

    await userEvent.click(screen.getByRole('button', { name: 'Train' }));

    expect(await screen.findByRole('group', { name: 'Side' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Order' })).not.toBeInTheDocument();
  });

  it('starts nothing while its trigger is disabled', async () => {
    renderTrain(createChapter(ETargetSide.White, 1), <Button disabled>Train</Button>);

    await userEvent.click(screen.getByRole('button', { name: 'Train' }));

    expect(startSession.requestStart).not.toHaveBeenCalled();
  });

  it('keeps the same trigger element when the choices change', () => {
    const { rerender } = renderTrain(createChapter(ETargetSide.White, 1));
    const trigger = screen.getByRole('button', { name: 'Train' });

    rerender(
      <StartSessionProvider>
        <StartSessionTrigger
          type={ESessionType.Train}
          chapters={[createChapter(ETargetSide.Both, 5)]}
          trigger={<Button>Train</Button>}
        />
      </StartSessionProvider>,
    );

    expect(screen.getByRole('button', { name: 'Train' })).toBe(trigger);
  });

  it('serves every trigger with one dropdown, for the chapter of the one pressed', async () => {
    const italian = createChapter(ETargetSide.White, 5);
    const sicilian = createChapter(ETargetSide.White, 3, 'Sicilian');
    render(
      <StartSessionProvider>
        <StartSessionTrigger
          type={ESessionType.Train}
          chapters={[italian]}
          trigger={<Button>Train Italian</Button>}
        />
        <StartSessionTrigger
          type={ESessionType.Learn}
          chapters={[sicilian]}
          trigger={<Button>Learn Sicilian</Button>}
        />
      </StartSessionProvider>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Learn Sicilian' }));
    expect(await screen.findAllByRole('dialog', { name: 'Start a session' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Start' }));

    expect(startSession.requestStart).toHaveBeenCalledWith(
      expect.objectContaining({ type: ESessionType.Learn, chapters: [sicilian] }),
    );
  });

  it('asks for the side afresh each time it opens', async () => {
    renderTrain(createChapter(ETargetSide.Both, 1));
    const train = screen.getByRole('button', { name: 'Train' });

    await userEvent.click(train);
    await userEvent.click(await screen.findByRole('button', { name: 'Black' }));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(train);
    await userEvent.click(await screen.findByRole('button', { name: 'Start' }));

    expect(startSession.requestStart).toHaveBeenCalledWith(
      expect.objectContaining({ sidePick: ETargetSide.Both }),
    );
  });

  it('warns before a saved session is discarded', async () => {
    const chapter = createChapter(ETargetSide.White, 1);
    startSession.pendingStart = {
      request: {
        type: ESessionType.Train,
        chapters: [chapter],
        order: ESessionOrder.Sequence,
        sidePick: ETargetSide.Both,
      },
      chapters: [],
      savedProgress: { done: 2, total: 6 },
    };

    renderTrain(chapter);

    expect(
      await screen.findByRole('alertdialog', { name: 'Start a new session?' }),
    ).toHaveTextContent('Your saved session: 2 of 6 drills done.');
  });
});

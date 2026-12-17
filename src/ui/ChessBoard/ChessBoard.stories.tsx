import type { Key } from '@lichess-org/chessground/types';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { ChessBoard } from './ChessBoard';

const meta = {
  title: 'UI/ChessBoard',
  component: ChessBoard,
  args: { orientation: 'white' },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['white', 'black'] },
    fen: { control: 'text' },
  },
  decorators: [
    (Story) => (
      <div className="max-w-180">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof ChessBoard>;

export default meta;
type Story = StoryObj<typeof meta>;

const AFTER_NF3 = 'rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1';

// ---------- Squares and overlays ----------

export const FreePlay: Story = {
  name: 'Free play',
};

export const Everything: Story = {
  args: {
    fen: 'r1bqkbnr/1ppppppp/p1n5/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 2 3',
    lastMove: ['g1', 'f3'],
    selected: 'h7',
    destinations: new Map<Key, Key[]>([['h7', ['h6', 'h5']]]),
    marks: new Map([
      ['b8', 'ok'],
      ['c6', 'ok'],
      ['a7', 'bad'],
      ['a6', 'bad'],
      ['e7', 'hint'],
      ['h6', 'drop'],
    ]),
    arrows: [
      { from: 'e7', to: 'e5', brush: 'hint' },
      { from: 'd7', to: 'd5', brush: 'learn' },
    ],
    badges: [
      { square: 'f3', kind: 'interesting' },
      { square: 'c6', kind: 'ok' },
      { square: 'a6', kind: 'bad' },
    ],
  },
};

export const LastMove: Story = {
  name: 'Last move',
  args: { fen: AFTER_NF3, lastMove: ['g1', 'f3'] },
};

export const LegalMoves: Story = {
  name: 'Selected + legal moves',
  args: {
    fen: AFTER_NF3,
    lastMove: ['g1', 'f3'],
    selected: 'h7',
    destinations: new Map<Key, Key[]>([
      ['h7', ['h6', 'h5']],
      ['g8', ['f6', 'h6']],
      ['b8', ['a6', 'c6']],
    ]),
  },
};

export const CaptureRings: Story = {
  name: 'Capture rings',
  args: {
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 2',
    lastMove: ['d7', 'd5'],
    selected: 'e4',
    destinations: new Map<Key, Key[]>([['e4', ['e5', 'd5']]]),
  },
};

export const DropTarget: Story = {
  name: 'Drop target',
  args: {
    fen: AFTER_NF3,
    selected: 'h7',
    destinations: new Map<Key, Key[]>([['h7', ['h6', 'h5']]]),
    marks: new Map([['h6', 'drop']]),
  },
};

export const Check: Story = {
  args: {
    fen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3',
    lastMove: ['d8', 'h4'],
    check: 'white',
  },
};

export const Correct: Story = {
  args: {
    fen: 'r1bqkbnr/pppppppp/2n5/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 2 2',
    marks: new Map([
      ['b8', 'ok'],
      ['c6', 'ok'],
    ]),
    badges: [{ square: 'c6', kind: 'ok' }],
  },
};

export const Wrong: Story = {
  args: {
    fen: 'rnbqkbnr/1ppppppp/p7/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 2',
    marks: new Map([
      ['a7', 'bad'],
      ['a6', 'bad'],
    ]),
    badges: [{ square: 'a6', kind: 'bad' }],
  },
};

export const HintPiece: Story = {
  name: 'Hint: piece',
  args: { fen: AFTER_NF3, lastMove: ['g1', 'f3'], marks: new Map([['e7', 'hint']]) },
};

export const HintArrow: Story = {
  name: 'Hint: arrow',
  args: {
    fen: AFTER_NF3,
    lastMove: ['g1', 'f3'],
    marks: new Map([['e7', 'hint']]),
    arrows: [{ from: 'e7', to: 'e5', brush: 'hint' }],
  },
};

export const LearnArrow: Story = {
  name: 'Learn arrow',
  args: {
    fen: AFTER_NF3,
    lastMove: ['g1', 'f3'],
    arrows: [{ from: 'd7', to: 'd5', brush: 'learn' }],
  },
};

// ---------- Badges ----------

export const TickAndCross: Story = {
  name: 'Badges: tick and cross',
  args: {
    fen: 'r1bqkbnr/1ppppppp/p1n5/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 0 3',
    badges: [
      { square: 'c6', kind: 'ok' },
      { square: 'a6', kind: 'bad' },
    ],
  },
};

export const MoveAnnotations: Story = {
  name: 'Badges: move annotations',
  args: {
    badges: [
      { square: 'a2', kind: 'brilliant' },
      { square: 'b2', kind: 'good' },
      { square: 'c2', kind: 'interesting' },
      { square: 'd2', kind: 'dubious' },
      { square: 'e2', kind: 'mistake' },
      { square: 'f2', kind: 'blunder' },
    ],
  },
};

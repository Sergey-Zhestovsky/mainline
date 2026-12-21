import type { Meta, StoryObj } from '@storybook/react-vite';

import { ChessBoardPreview } from '@/ui/ChessBoardPreview/ChessBoardPreview';

import { Tooltip, TooltipTrigger } from './Tooltip';
import { createTooltipHandle } from './Tooltip.handle';

interface IBoard {
  fen: string;
  lastMove: [string, string];
}

const boards: IBoard[] = [
  { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR', lastMove: ['e7', 'e5'] },
  { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R', lastMove: ['b8', 'c6'] },
  { fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R', lastMove: ['f1', 'c4'] },
];

const handle = createTooltipHandle<IBoard>();

const meta = {
  title: 'UI/Tooltip',
  component: Tooltip<IBoard>,
  args: {
    handle,
    children: (board) => {
      if (!board) return null;

      return (
        <ChessBoardPreview
          fen={board.fen}
          lastMove={board.lastMove}
          aria-label="Last position of the drill"
          size={240}
        />
      );
    },
  },
  argTypes: {
    side: { control: 'inline-radio', options: ['top', 'bottom', 'left', 'right'] },
    handle: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Tooltip<IBoard>>;

export default meta;

type TStory = StoryObj<typeof meta>;

/** One tooltip shared by small boards: rest the pointer on a board to see it bigger. */
export const SharedByBoards: TStory = {
  render: (args) => (
    <div className="flex flex-col gap-3">
      {boards.map((board) => (
        <TooltipTrigger key={board.fen} handle={handle} payload={board} className="w-16">
          <ChessBoardPreview
            fen={board.fen}
            lastMove={board.lastMove}
            aria-label="Last position of the drill"
          />
        </TooltipTrigger>
      ))}
      <Tooltip {...args} />
    </div>
  ),
};

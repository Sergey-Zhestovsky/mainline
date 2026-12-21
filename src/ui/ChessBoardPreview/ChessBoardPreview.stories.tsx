import type { Meta, StoryObj } from '@storybook/react-vite';

import { ChessBoardPreview } from './ChessBoardPreview';

/** The Najdorf's English Attack after 10.O-O-O Nbd7. */
const NAJDORF = 'r2q1rk1/1p1nbppp/p2pbn2/4p3/4P3/1NN1BP2/PPPQ2PP/2KR1B1R';

const meta = {
  title: 'UI/ChessBoardPreview',
  component: ChessBoardPreview,
  args: {
    'fen': NAJDORF,
    'lastMove': ['b8', 'd7'],
    'orientation': 'white',
    'aria-label': 'Last position of the drill',
    'size': 256,
  },
  argTypes: {
    orientation: { control: 'inline-radio', options: ['white', 'black'] },
    size: { control: { type: 'range', min: 32, max: 480, step: 4 } },
  },
} satisfies Meta<typeof ChessBoardPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

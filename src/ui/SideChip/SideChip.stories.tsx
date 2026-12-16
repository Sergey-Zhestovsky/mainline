import type { Meta, StoryObj } from '@storybook/react-vite';

import { SideChip } from './SideChip';
import type { TSideChipSide } from './SideChip';

const meta = {
  title: 'UI/SideChip',
  component: SideChip,
  args: { side: 'white' },
  argTypes: {
    side: {
      control: 'inline-radio',
      options: ['white', 'black', 'both'] satisfies TSideChipSide[],
    },
  },
} satisfies Meta<typeof SideChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const White: Story = {};
export const Black: Story = { args: { side: 'black' } };
export const Both: Story = { args: { side: 'both' } };

export const All: Story = {
  render: () => {
    return (
      <div className="flex items-center gap-3">
        {(['white', 'black', 'both'] satisfies TSideChipSide[]).map((side) => (
          <SideChip key={side} side={side} />
        ))}
      </div>
    );
  },
};

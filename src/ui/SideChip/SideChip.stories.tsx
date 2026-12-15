import type { Meta, StoryObj } from '@storybook/react-vite';

import { SideChip } from './SideChip';
import { ESideChipSide } from './SideChip.types';

const meta = {
  title: 'UI/SideChip',
  component: SideChip,
  args: { side: ESideChipSide.White },
  argTypes: { side: { control: 'inline-radio', options: Object.values(ESideChipSide) } },
} satisfies Meta<typeof SideChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const White: Story = {};
export const Black: Story = { args: { side: ESideChipSide.Black } };
export const Both: Story = { args: { side: ESideChipSide.Both } };

export const All: Story = {
  render: () => {
    return (
      <div className="flex items-center gap-3">
        {Object.values(ESideChipSide).map((side) => (
          <SideChip key={side} side={side} />
        ))}
      </div>
    );
  },
};

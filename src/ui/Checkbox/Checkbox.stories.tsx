import type { Meta, StoryObj } from '@storybook/react-vite';

import { Checkbox } from './Checkbox';

const meta = {
  title: 'UI/Checkbox',
  component: Checkbox,
  args: { label: 'Sicilian Najdorf' },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Unchecked: Story = {};
export const Indeterminate: Story = { args: { label: 'Select all', indeterminate: true } };
export const MinusMark: Story = {
  args: { label: 'Deselect all', mark: 'minus', defaultChecked: true },
};
export const WithoutLabel: Story = {
  args: { 'label': undefined, 'aria-label': 'Select Italian Game' },
};

export const Group: Story = {
  render: () => {
    return (
      <div className="flex flex-wrap items-center gap-7">
        <Checkbox label="Sicilian Najdorf" defaultChecked />
        <Checkbox label="Italian Game" />
        <Checkbox label="Disabled" disabled />
      </div>
    );
  },
};

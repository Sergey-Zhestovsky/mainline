import type { Meta, StoryObj } from '@storybook/react-vite';

import { GridIcon, TableIcon } from '@/ui/icons/icons';

import { SegmentedControl } from './SegmentedControl';

const coordinates = [
  { value: 'inside', label: 'Inside' },
  { value: 'outside', label: 'Outside' },
  { value: 'off', label: 'Off' },
] as const;

const meta = {
  title: 'UI/SegmentedControl',
  component: SegmentedControl,
  args: { 'options': coordinates, 'defaultValue': 'inside', 'aria-label': 'Coordinates' },
} satisfies Meta<typeof SegmentedControl<string>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Disabled: Story = { args: { disabled: true } };
export const Icons: Story = {
  args: {
    'options': [
      { 'value': 'table', 'icon': TableIcon, 'aria-label': 'Table view' },
      { 'value': 'cards', 'icon': GridIcon, 'aria-label': 'Card view' },
    ],
    'defaultValue': 'table',
    'aria-label': 'View',
  },
};

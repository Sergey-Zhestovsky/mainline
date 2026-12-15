import type { Meta, StoryObj } from '@storybook/react-vite';

import { Slider } from './Slider';

const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

const meta = {
  title: 'UI/Slider',
  component: Slider,
  args: {
    'aria-label': 'Default',
    'min': 0,
    'max': 2000,
    'step': 100,
    'defaultValue': 500,
    'formatValue': seconds,
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutValue: Story = { args: { showValue: false } };
export const Disabled: Story = { args: { disabled: true } };

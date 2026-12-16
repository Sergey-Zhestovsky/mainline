import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@/ui/Button/Button';

import { Popover } from './Popover';
import { EPopupAlign, EPopupSide } from './Popover.types';

const meta = {
  title: 'UI/Popover',
  component: Popover,
  args: {
    'aria-label': 'Start a session',
    'trigger': <Button>Train selected · 3</Button>,
    'className': 'flex w-85 flex-col gap-4.5 p-5',
    'children': (
      <>
        <div className="flex flex-col gap-2">
          <p className="m-0 text-caption font-semibold text-muted uppercase">Order</p>
          <p className="m-0 text-body">Controls for the session go here.</p>
        </div>
        <Button>Start</Button>
      </>
    ),
  },
  argTypes: {
    side: { control: 'inline-radio', options: Object.values(EPopupSide) },
    align: { control: 'inline-radio', options: Object.values(EPopupAlign) },
    trigger: { control: false },
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="flex justify-center">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** Drawn open, for checking the look in both themes. */
export const Open: Story = { args: { defaultOpen: true } };

import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@/ui/Button/Button';

import { Popover } from './Popover';
import type { TPopupAlign, TPopupSide } from './Popover';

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
    side: {
      control: 'inline-radio',
      options: ['top', 'bottom', 'left', 'right'] satisfies TPopupSide[],
    },
    align: { control: 'inline-radio', options: ['start', 'center', 'end'] satisfies TPopupAlign[] },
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

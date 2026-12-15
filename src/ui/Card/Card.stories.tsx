import type { Meta, StoryObj } from '@storybook/react-vite';

import { Card } from './Card';

const meta = {
  title: 'UI/Card',
  component: Card,
  args: { flush: false },
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    return (
      <Card {...args} className="flex flex-col gap-2">
        <p className="m-0 text-[18px]/[1.3] font-semibold">Sicilian Najdorf</p>
        <p className="m-0 text-body text-muted">24 drills · playing Black</p>
      </Card>
    );
  },
};

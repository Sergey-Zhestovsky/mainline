import type { Meta, StoryObj } from '@storybook/react-vite';

import { Card } from './Card';

const meta = {
  title: 'UI/Card',
  component: Card,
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

/** No padding of its own: the content sets it, and a footer sits under a divider. */
export const Flush: Story = {
  render: (args) => {
    return (
      <Card {...args} flush className="flex flex-col">
        <div className="flex flex-col gap-2 p-4">
          <p className="m-0 text-[18px]/[1.3] font-semibold">Italian Game</p>
          <p className="m-0 text-body text-muted">12 drills · playing White</p>
        </div>
        <div className="border-t border-border px-2.5 pt-2 pb-2.5 text-right text-body text-muted">
          Footer
        </div>
      </Card>
    );
  },
};

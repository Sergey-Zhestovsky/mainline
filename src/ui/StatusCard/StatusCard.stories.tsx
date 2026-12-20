import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@/ui/Button/Button';
import { ArrowLeftIcon, CloseIcon, RetryIcon, SearchOffIcon, WarningIcon } from '@/ui/icons/icons';

import { StatusCard } from './StatusCard';

const meta = {
  title: 'UI/StatusCard',
  component: StatusCard,
  args: {
    icon: SearchOffIcon,
    tone: 'neutral',
    size: 'regular',
    headingLevel: 2,
    title: 'Page not found',
  },
  argTypes: {
    icon: { control: false },
    tone: { control: 'inline-radio', options: ['neutral', 'error'] },
    size: { control: 'inline-radio', options: ['regular', 'small'] },
    headingLevel: { control: 'inline-radio', options: [1, 2] },
  },
  decorators: [
    (Story) => (
      <div className="max-w-300">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof StatusCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    return (
      <StatusCard {...args}>
        <p className="max-w-130 text-body-lg text-muted">
          There is nothing at this address. The link may be mistyped, or the chapter it pointed to
          was deleted.
        </p>
        <Button icon={ArrowLeftIcon}>Go to Chapters</Button>
      </StatusCard>
    );
  },
};

export const Small: Story = {
  args: { size: 'small', title: 'No chapters match' },
  render: (args) => {
    return (
      <StatusCard {...args}>
        <p className="max-w-120 text-body text-muted">
          No chapter name contains “Najdorf”. Clear the search or pick another side.
        </p>
        <Button variant="secondary" icon={CloseIcon}>
          Clear search
        </Button>
      </StatusCard>
    );
  },
};

export const Failure: Story = {
  args: { icon: WarningIcon, tone: 'error', title: 'Something went wrong' },
  render: (args) => {
    return (
      <StatusCard {...args}>
        <p className="max-w-140 text-body-lg text-muted">
          Mainline hit an unexpected error and stopped. Your chapters and drills are saved on this
          device, so reloading is safe.
        </p>
        <Button icon={RetryIcon}>Reload</Button>
      </StatusCard>
    );
  },
};

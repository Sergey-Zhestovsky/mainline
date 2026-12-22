import type { Meta, StoryObj } from '@storybook/react-vite';

import { PlayIcon, PlusIcon, RetryIcon, TrashIcon, UploadIcon } from '@/ui/icons/icons';

import { Button } from './Button';
import type { TButtonSize, TButtonTone, TButtonVariant } from './Button';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: {
    children: 'Start',
    variant: 'primary',
    tone: 'default',
    size: 'regular',
    disabled: false,
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'secondary', 'text'] satisfies TButtonVariant[],
    },
    tone: { control: 'inline-radio', options: ['default', 'danger'] satisfies TButtonTone[] },
    size: {
      control: 'inline-radio',
      options: ['regular', 'small', 'large'] satisfies TButtonSize[],
    },
    disabled: { control: 'boolean' },
    icon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** The large size, for the one action a screen leads to, such as Next drill. */
export const Large: Story = { args: { size: 'large', icon: PlayIcon, children: 'Next drill' } };

const samples = [
  { variant: 'primary', tone: 'default', label: 'Start', Icon: PlayIcon },
  {
    variant: 'secondary',
    tone: 'default',
    label: 'Import',
    Icon: UploadIcon,
  },
  { variant: 'text', tone: 'default', label: 'Add', Icon: PlusIcon },
  { variant: 'primary', tone: 'danger', label: 'Delete', Icon: TrashIcon },
  { variant: 'secondary', tone: 'danger', label: 'Retry', Icon: RetryIcon },
  { variant: 'text', tone: 'danger', label: 'Remove', Icon: TrashIcon },
] as const;

/**
 * Every variant in both tones, at both sizes, with and without an icon, and disabled. Hover and
 * press them to see the states.
 */
export const Matrix: Story = {
  render: () => {
    return (
      <div className="grid grid-cols-[repeat(5,max-content)] items-center gap-x-3.5 gap-y-4">
        {['Regular', 'Regular + icon', 'Small', 'Small + icon', 'Disabled'].map((heading) => (
          <span key={heading} className="text-label text-muted uppercase">
            {heading}
          </span>
        ))}
        {samples.map(({ variant, tone, label, Icon }) => (
          <div key={`${variant}-${tone}`} className="contents">
            <Button variant={variant} tone={tone}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} icon={Icon}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} size="small">
              {label}
            </Button>
            <Button variant={variant} tone={tone} size="small" icon={Icon}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} disabled>
              {label}
            </Button>
          </div>
        ))}
      </div>
    );
  },
};

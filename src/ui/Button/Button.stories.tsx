import type { Meta, StoryObj } from '@storybook/react-vite';

import { PlayIcon, PlusIcon, RetryIcon, TrashIcon, UploadIcon } from '@/ui/icons/icons';

import { Button } from './Button';
import { EButtonSize, EButtonTone, EButtonVariant } from './Button.types';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: {
    children: 'Start',
    variant: EButtonVariant.Primary,
    tone: EButtonTone.Default,
    size: EButtonSize.Regular,
    disabled: false,
  },
  argTypes: {
    variant: { control: 'select', options: Object.values(EButtonVariant) },
    tone: { control: 'inline-radio', options: Object.values(EButtonTone) },
    size: { control: 'inline-radio', options: Object.values(EButtonSize) },
    disabled: { control: 'boolean' },
    icon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const samples = [
  { variant: EButtonVariant.Primary, tone: EButtonTone.Default, label: 'Start', Icon: PlayIcon },
  {
    variant: EButtonVariant.Secondary,
    tone: EButtonTone.Default,
    label: 'Import',
    Icon: UploadIcon,
  },
  { variant: EButtonVariant.Text, tone: EButtonTone.Default, label: 'Add', Icon: PlusIcon },
  { variant: EButtonVariant.Primary, tone: EButtonTone.Danger, label: 'Delete', Icon: TrashIcon },
  { variant: EButtonVariant.Secondary, tone: EButtonTone.Danger, label: 'Retry', Icon: RetryIcon },
  { variant: EButtonVariant.Text, tone: EButtonTone.Danger, label: 'Remove', Icon: TrashIcon },
];

/** Every variant in both tones, at both sizes, with and without an icon, and disabled. Hover and press them to see the states. */
export const Matrix: Story = {
  render: () => {
    return (
      <div className="grid grid-cols-[repeat(5,max-content)] items-center gap-x-3.5 gap-y-4">
        {['Regular', 'Regular + icon', 'Small', 'Small + icon', 'Disabled'].map((heading) => (
          <span key={heading} className="text-caption font-semibold text-muted uppercase">
            {heading}
          </span>
        ))}
        {samples.map(({ variant, tone, label, Icon }) => (
          <div key={`${variant}-${tone}`} className="contents">
            <Button variant={variant} tone={tone}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} icon={<Icon />}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} size={EButtonSize.Small}>
              {label}
            </Button>
            <Button variant={variant} tone={tone} size={EButtonSize.Small} icon={<Icon />}>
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

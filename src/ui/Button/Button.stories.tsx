import type { Meta, StoryObj } from '@storybook/react-vite';

import { PlayIcon, PlusIcon, RetryIcon, TrashIcon, UploadIcon } from '@/ui/icons';

import { Button } from './Button';
import { EButtonSize, EButtonVariant } from './Button.types';

const meta = {
  title: 'UI/Button',
  component: Button,
  args: { children: 'Start', variant: EButtonVariant.Primary, size: EButtonSize.Regular },
  argTypes: {
    variant: { control: 'select', options: Object.values(EButtonVariant) },
    size: { control: 'inline-radio', options: Object.values(EButtonSize) },
    icon: { control: false },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = { args: { variant: EButtonVariant.Secondary, children: 'Import' } };
export const Text: Story = { args: { variant: EButtonVariant.Text, children: 'Add' } };
export const Danger: Story = { args: { variant: EButtonVariant.Danger, children: 'Retry' } };
export const DangerPrimary: Story = {
  args: { variant: EButtonVariant.DangerPrimary, children: 'Delete' },
};
export const WithIcon: Story = { args: { icon: <PlayIcon /> } };
export const Small: Story = { args: { size: EButtonSize.Small } };
export const Disabled: Story = { args: { disabled: true } };

const samples = [
  { variant: EButtonVariant.Primary, label: 'Start', Icon: PlayIcon },
  { variant: EButtonVariant.Secondary, label: 'Import', Icon: UploadIcon },
  { variant: EButtonVariant.Text, label: 'Add', Icon: PlusIcon },
  { variant: EButtonVariant.Danger, label: 'Retry', Icon: RetryIcon },
  { variant: EButtonVariant.DangerPrimary, label: 'Delete', Icon: TrashIcon },
];

/** Every variant at both sizes, with and without an icon, and disabled. Hover and press them to see the states. */
export const Matrix: Story = {
  render: () => {
    return (
      <div className="grid grid-cols-[repeat(5,max-content)] items-center gap-x-2.5 gap-y-3">
        {['Regular', 'Regular + icon', 'Small', 'Small + icon', 'Disabled'].map((heading) => (
          <span key={heading} className="text-caption font-semibold text-muted uppercase">
            {heading}
          </span>
        ))}
        {samples.map(({ variant, label, Icon }) => (
          <div key={variant} className="contents">
            <Button variant={variant}>{label}</Button>
            <Button variant={variant} icon={<Icon />}>
              {label}
            </Button>
            <Button variant={variant} size={EButtonSize.Small}>
              {label}
            </Button>
            <Button variant={variant} size={EButtonSize.Small} icon={<Icon />}>
              {label}
            </Button>
            <Button variant={variant} disabled>
              {label}
            </Button>
          </div>
        ))}
      </div>
    );
  },
};

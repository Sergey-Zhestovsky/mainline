import type { Meta, StoryObj } from '@storybook/react-vite';

import { MoonIcon, TrashIcon } from '@/ui/icons/icons';

import { IconButton } from './IconButton';
import type { TIconButtonSize, TIconButtonVariant } from './IconButton';

const meta = {
  title: 'UI/IconButton',
  component: IconButton,
  args: {
    'aria-label': 'Delete',
    'icon': TrashIcon,
    'variant': 'plain',
    'size': 'regular',
    'disabled': false,
  },
  argTypes: {
    variant: {
      control: 'inline-radio',
      options: ['plain', 'outline'] satisfies TIconButtonVariant[],
    },
    size: { control: 'inline-radio', options: ['regular', 'small'] satisfies TIconButtonSize[] },
    disabled: { control: 'boolean' },
    icon: { control: false },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const samples = [
  { variant: 'plain', label: 'Delete', Icon: TrashIcon },
  { variant: 'outline', label: 'Switch theme', Icon: MoonIcon },
] as const;

/** Both variants at both sizes, and disabled. Small buttons draw a 16px icon. Hover and press them to see the states. */
export const Matrix: Story = {
  render: () => {
    return (
      <div className="grid grid-cols-[repeat(4,max-content)] items-center gap-x-6 gap-y-4">
        {['Variant', 'Regular', 'Small', 'Disabled'].map((heading) => (
          <span key={heading} className="text-caption font-semibold text-muted uppercase">
            {heading}
          </span>
        ))}
        {samples.map(({ variant, label, Icon }) => (
          <div key={variant} className="contents">
            <span className="text-caption text-muted">{variant}</span>
            <IconButton variant={variant} icon={Icon} aria-label={label} />
            <IconButton variant={variant} size="small" icon={Icon} aria-label={label} />
            <IconButton variant={variant} icon={Icon} aria-label={label} disabled />
          </div>
        ))}
      </div>
    );
  },
};

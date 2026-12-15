import type { Meta, StoryObj } from '@storybook/react-vite';

import { MoonIcon, TrashIcon } from '@/ui/icons/icons';

import { IconButton } from './IconButton';
import { EIconButtonSize, EIconButtonVariant } from './IconButton.types';

const meta = {
  title: 'UI/IconButton',
  component: IconButton,
  args: {
    'aria-label': 'Delete',
    'children': <TrashIcon />,
    'variant': EIconButtonVariant.Plain,
    'size': EIconButtonSize.Regular,
    'disabled': false,
  },
  argTypes: {
    variant: { control: 'inline-radio', options: Object.values(EIconButtonVariant) },
    size: { control: 'inline-radio', options: Object.values(EIconButtonSize) },
    disabled: { control: 'boolean' },
    children: { control: false },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

const samples = [
  { variant: EIconButtonVariant.Plain, label: 'Delete', Icon: TrashIcon },
  { variant: EIconButtonVariant.Outline, label: 'Switch theme', Icon: MoonIcon },
];

/** Both variants at both sizes, and disabled. Small buttons take a 16px icon. Hover and press them to see the states. */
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
            <IconButton variant={variant} aria-label={label}>
              <Icon />
            </IconButton>
            <IconButton variant={variant} size={EIconButtonSize.Small} aria-label={label}>
              <Icon size={16} />
            </IconButton>
            <IconButton variant={variant} aria-label={label} disabled>
              <Icon />
            </IconButton>
          </div>
        ))}
      </div>
    );
  },
};

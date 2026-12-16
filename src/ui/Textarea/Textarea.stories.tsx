import type { Meta, StoryObj } from '@storybook/react-vite';

import { Textarea } from './Textarea';

/** The bare control, with the same look as `Input`. Prefer `TextField` with `multiline`. */
const meta = {
  title: 'UI/Textarea',
  component: Textarea,
  args: {
    'placeholder': 'Paste a PGN',
    'aria-label': 'PGN',
    'disabled': false,
    'mono': true,
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = {
  args: { 'defaultValue': '1. e4 c5 2. Nf3 ??', 'aria-invalid': true },
};

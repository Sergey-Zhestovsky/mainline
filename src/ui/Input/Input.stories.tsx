import type { Meta, StoryObj } from '@storybook/react-vite';

import { Input } from './Input';

/** The bare control. Prefer `TextField`, which adds the label, help text and error. */
const meta = {
  title: 'UI/Input',
  component: Input,
  args: {
    'placeholder': 'e.g. Sicilian Najdorf',
    'aria-label': 'Chapter name',
    'disabled': false,
    'mono': false,
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Invalid: Story = {
  args: { 'defaultValue': 'Sicilian Najdorf', 'aria-invalid': true },
};

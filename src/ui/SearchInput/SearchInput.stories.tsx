import type { Meta, StoryObj } from '@storybook/react-vite';

import { SearchInput } from './SearchInput';

const meta = {
  title: 'UI/SearchInput',
  component: SearchInput,
  args: { 'aria-label': 'Search chapters', 'placeholder': 'Search by name', 'disabled': false },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof SearchInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** With a value, the clear button shows. */
export const WithValue: Story = { args: { defaultValue: 'Sicilian' } };
export const Disabled: Story = { args: { disabled: true } };

import type { Meta, StoryObj } from '@storybook/react-vite';

import { TextField } from './TextField';

const meta = {
  title: 'UI/TextField',
  component: TextField,
  args: {
    label: 'Chapter name',
    placeholder: 'e.g. Sicilian Najdorf',
    disabled: false,
    mono: false,
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithHelpText: Story = { args: { description: 'Help text sits under the field.' } };
export const Invalid: Story = {
  args: { defaultValue: 'Sicilian Najdorf', error: 'Name already exists. Pick another name.' },
};
export const Disabled: Story = { args: { defaultValue: 'Sicilian Najdorf', disabled: true } };
/** A multi-line, monospaced field for pasting PGN. */
export const Pgn: Story = {
  args: {
    label: 'PGN text',
    placeholder: '1. e4 c5 2. Nf3 d6 ...',
    multiline: true,
    mono: true,
    rows: 3,
  },
};

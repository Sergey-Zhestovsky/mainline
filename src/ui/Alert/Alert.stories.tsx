import type { Meta, StoryObj } from '@storybook/react-vite';

import { WarningIcon } from '@/ui/icons/icons';

import { Alert } from './Alert';
import { EAlertTone } from './Alert.types';

const meta = {
  title: 'UI/Alert',
  component: Alert,
  args: {
    tone: EAlertTone.Info,
    title: 'Your move',
    children: 'Neutral: instructions and status.',
  },
  argTypes: {
    tone: { control: 'select', options: Object.values(EAlertTone) },
    icon: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="max-w-lg">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Hint: Story = {
  args: { tone: EAlertTone.Hint, title: 'Hint', children: 'Look at the knight on f6.' },
};
export const Success: Story = {
  args: { tone: EAlertTone.Success, title: 'Correct', children: '6...e5. White replies in 0.5 s.' },
};
export const Warning: Story = {
  args: {
    tone: EAlertTone.Warning,
    title: 'Learn mode',
    children: 'Play the shown move to learn the line.',
  },
};
export const Error: Story = {
  args: {
    tone: EAlertTone.Error,
    title: 'Not the move',
    children: 'That is not in your repertoire. Try again.',
  },
};
export const TitleOnly: Story = { args: { children: undefined } };
export const CustomIcon: Story = {
  args: {
    tone: EAlertTone.Error,
    icon: WarningIcon,
    title: 'This can’t be undone',
    children: 'Export the chapter as PGN first if you may need it again.',
  },
};

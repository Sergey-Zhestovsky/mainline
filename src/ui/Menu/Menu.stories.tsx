import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button } from '@/ui/Button/Button';
import { GraduationCapIcon, PlayIcon, TrashIcon, UploadIcon } from '@/ui/icons/icons';

import { Menu, MenuItem } from './Menu';

const meta = {
  title: 'UI/Menu',
  component: Menu,
  args: {
    trigger: <Button>More actions</Button>,
    children: (
      <>
        <MenuItem icon={PlayIcon} onClick={fn()}>
          Train
        </MenuItem>
        <MenuItem icon={GraduationCapIcon} onClick={fn()}>
          Learn
        </MenuItem>
        <MenuItem icon={UploadIcon} onClick={fn()}>
          Export PGN
        </MenuItem>
        <MenuItem icon={TrashIcon} danger onClick={fn()}>
          Delete chapter
        </MenuItem>
      </>
    ),
  },
  argTypes: { trigger: { control: false }, children: { control: false } },
  decorators: [
    (Story) => (
      <div className="flex justify-center">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = { args: { open: true } };
export const WithDisabledItem: Story = {
  args: {
    children: (
      <>
        <MenuItem>Name</MenuItem>
        <MenuItem>Date added</MenuItem>
        <MenuItem disabled>Last trained</MenuItem>
      </>
    ),
  },
};

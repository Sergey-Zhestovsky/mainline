import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';

import { Button } from '@/ui/Button/Button';
import { EButtonTone, EButtonVariant } from '@/ui/Button/Button.types';
import { TrashIcon, UploadIcon } from '@/ui/icons/icons';

import { ConfirmDialog } from './ConfirmDialog';

const meta = {
  title: 'UI/ConfirmDialog',
  component: ConfirmDialog,
  args: {
    title: 'Delete “Sicilian Najdorf”?',
    confirmLabel: 'Delete chapter',
    confirmTone: EButtonTone.Danger,
    confirmIcon: TrashIcon,
    onConfirm: fn(),
    closeOnOutsideClick: false,
    trigger: (
      <Button variant={EButtonVariant.Secondary} tone={EButtonTone.Danger}>
        Delete chapter
      </Button>
    ),
    children: (
      <p className="m-0">
        The chapter and its <strong className="text-text">27 drills</strong> will be deleted from
        this device. This can’t be undone.
      </p>
    ),
  },
  argTypes: {
    trigger: { control: false },
    children: { control: false },
    confirmIcon: { control: false },
    closeOnOutsideClick: { control: 'boolean' },
  },
} satisfies Meta<typeof ConfirmDialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const RestoreBackupOpen: Story = {
  args: {
    defaultOpen: true,
    title: 'Replace your 14 chapters with 9 from the backup?',
    confirmLabel: 'Replace',
    confirmIcon: UploadIcon,
    children: (
      <p className="m-0">
        All chapters and drills on this device will be replaced by the{' '}
        <strong className="text-text">9 chapters</strong> in the backup.
      </p>
    ),
  },
};

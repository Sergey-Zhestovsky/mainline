import type { Meta, StoryObj } from '@storybook/react-vite';

import { Button } from '@/ui/Button/Button';
import { EButtonVariant } from '@/ui/Button/Button.types';

import { Modal, ModalClose } from './Modal';

const meta = {
  title: 'UI/Modal',
  component: Modal,
  args: {
    title: 'Modal title',
    children: <p className="m-0 text-body">Body content goes between the header and the footer.</p>,
    footer: (
      <>
        <ModalClose>
          <Button variant={EButtonVariant.Secondary}>Cancel</Button>
        </ModalClose>
        <ModalClose>
          <Button>Continue</Button>
        </ModalClose>
      </>
    ),
    trigger: <Button variant={EButtonVariant.Secondary}>Open modal</Button>,
  },
  argTypes: {
    trigger: { control: false },
    footer: { control: false },
    children: { control: false },
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithoutFooter: Story = { args: { footer: undefined, defaultOpen: true } };

import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect } from 'react';

import { Button } from '@/ui/Button/Button';
import { EButtonVariant } from '@/ui/Button/Button.types';

import { ToastProvider } from './Toast';
import { EToastTone } from './Toast.types';
import { useToast } from './useToast';

const samples = [
  {
    tone: EToastTone.Error,
    title: 'Chapter could not be read',
    description: 'It is left out of your lists.',
  },
  { tone: EToastTone.Warning, title: 'Saved session could not be restored' },
  { tone: EToastTone.Success, title: 'Backup exported', description: 'mainline-backup.json' },
  { tone: EToastTone.Hint, title: 'Tip', description: 'Press H for a hint during a drill.' },
  { tone: EToastTone.Info, title: 'Chapter imported' },
];

function Demo({ showOnMount, timeout = 6000 }: { showOnMount: boolean; timeout?: number }) {
  const toast = useToast();

  useEffect(() => {
    if (!showOnMount) return;
    samples.slice(0, 3).forEach((sample) => toast.show({ ...sample, timeout }));
  }, [showOnMount, toast, timeout]);

  return (
    <div className="flex flex-wrap gap-3">
      {samples.map((sample) => (
        <Button
          key={sample.tone}
          variant={EButtonVariant.Secondary}
          onClick={() => toast.show({ ...sample, timeout })}
        >
          Show {sample.tone}
        </Button>
      ))}
      <Button variant={EButtonVariant.Text} onClick={() => toast.close()}>
        Close all
      </Button>
    </div>
  );
}

const meta = {
  title: 'UI/Toast',
  component: Demo,
  args: { showOnMount: false, timeout: 6000 },
  argTypes: {
    showOnMount: { control: 'boolean' },
    timeout: { control: { type: 'range', min: 0, max: 10000, step: 100 } },
  },
  decorators: [
    (Story) => (
      <ToastProvider>
        <Story />
      </ToastProvider>
    ),
  ],
} satisfies Meta<typeof Demo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playground: Story = {};
export const Stack: Story = { args: { showOnMount: true } };

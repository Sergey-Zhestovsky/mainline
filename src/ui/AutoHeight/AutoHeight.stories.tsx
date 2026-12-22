import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';

import { Button } from '@/ui/Button/Button';

import { AutoHeight } from './AutoHeight';

const meta = {
  title: 'UI/AutoHeight',
  component: AutoHeight,
  args: { children: null },
} satisfies Meta<typeof AutoHeight>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Grows and shrinks a box of buttons, so the text below it slides. */
function AutoHeightDemo() {
  const [isTall, setIsTall] = useState(false);

  return (
    <div className="flex max-w-sm flex-col gap-4">
      <AutoHeight>
        {isTall ? (
          <div className="flex flex-col gap-2">
            <Button size="large" className="w-full" onClick={() => setIsTall(false)}>
              Next drill
            </Button>
            <div className="flex justify-center">
              <Button variant="text">Retry drill</Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => setIsTall(true)}>
            Hint
          </Button>
        )}
      </AutoHeight>
      <p className="m-0 text-body text-muted">This text moves with the box above.</p>
    </div>
  );
}

export const Default: Story = {
  render: () => <AutoHeightDemo />,
};

/** Opens and closes a box anchored to its bottom edge, so its content fades in and out. */
function AutoHeightOpenCloseDemo() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex max-w-sm flex-col gap-4">
      <Button variant="secondary" onClick={() => setIsOpen(!isOpen)}>
        {isOpen ? 'Close' : 'Open'}
      </Button>
      <AutoHeight anchor="bottom">
        {isOpen && (
          <Button size="large" className="w-full">
            Next drill
          </Button>
        )}
      </AutoHeight>
      <p className="m-0 text-body text-muted">This text moves with the box above.</p>
    </div>
  );
}

export const OpenAndClose: Story = {
  render: () => <AutoHeightOpenCloseDemo />,
};

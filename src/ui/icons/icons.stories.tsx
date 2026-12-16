import type { Meta, StoryObj } from '@storybook/react-vite';

import * as icons from './icons';
import type { IIconProps } from './icons';

const entries = Object.entries(icons).filter(([name]) => name.endsWith('Icon'));

function IconGallery({ size, color }: IIconProps & { color?: string }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-3 p-0">
      {entries.map(([name, Icon]) => (
        <li
          key={name}
          className="flex flex-col items-center gap-2 rounded border border-border bg-surface p-4"
          style={{ color }}
        >
          <Icon size={size} />
          <span className="text-caption text-muted">{name}</span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: 'UI/Icons',
  component: IconGallery,
  args: { size: 18 },
  argTypes: {
    size: { control: { type: 'range', min: 12, max: 96, step: 2 } },
    color: { control: 'color' },
  },
} satisfies Meta<typeof IconGallery>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {};

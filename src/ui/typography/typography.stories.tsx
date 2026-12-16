import type { Meta, StoryObj } from '@storybook/react-vite';
import { useLayoutEffect, useRef, useState } from 'react';

import { cn } from '@/utils/cn';

interface ITypeStyle {
  name: string;
  className: string;
  sample: string;
}

const styles: ITypeStyle[] = [
  { name: 'h1', className: 'font-serif text-h1', sample: 'Chapters' },
  { name: 'h2', className: 'font-serif text-h2', sample: 'Session complete' },
  { name: 'h3', className: 'font-serif text-h3', sample: 'Import a PGN' },
  {
    name: 'lead',
    className: 'font-serif text-lead',
    sample: 'Drill the lines you play until they stick.',
  },
  {
    name: 'body-lg',
    className: 'font-sans text-body-lg',
    sample: 'Pick a chapter and start a session.',
  },
  {
    name: 'body',
    className: 'font-sans text-body',
    sample: 'Move, capture, correct and wrong-move sounds.',
  },
  { name: 'title', className: 'font-sans text-title', sample: 'Move hints' },
  { name: 'title-sm', className: 'font-sans text-title-sm', sample: 'Reply delay' },
  { name: 'caption', className: 'font-sans text-caption', sample: 'White · 6.Be3' },
  { name: 'label', className: 'font-sans text-label uppercase', sample: 'Chapter name' },
  {
    name: 'help',
    className: 'font-sans text-help',
    sample: 'The side you play. The app plays the other side.',
  },
  {
    name: 'pgn',
    className: 'font-mono text-pgn',
    sample: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6',
  },
  { name: 'pgn-sm', className: 'font-mono text-pgn-sm', sample: '1.e4 c5 2.Nf3 d6 3.d4 cxd4' },
];

// Reads the rendered size, line height and weight, so the labels always match app.css.
function Specimen({ name, className, sample }: ITypeStyle) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [metrics, setMetrics] = useState('');

  useLayoutEffect(() => {
    if (!ref.current) return;
    const style = getComputedStyle(ref.current);
    setMetrics(`${style.fontSize} / ${style.lineHeight} / ${style.fontWeight}`);
  }, []);

  return (
    <li className="grid grid-cols-[240px_minmax(0,1fr)] items-center gap-4 border-b border-border py-4">
      <div className="flex flex-col gap-1">
        <code className="font-mono text-pgn-sm text-text">{className}</code>
        <span className="text-help text-muted">
          {name} · {metrics}
        </span>
      </div>
      <p ref={ref} className={cn('m-0 truncate text-text', className)}>
        {sample}
      </p>
    </li>
  );
}

function TypeScale() {
  return (
    <ul className="m-0 list-none p-0">
      {styles.map((style) => (
        <Specimen key={style.name} {...style} />
      ))}
    </ul>
  );
}

const meta = {
  title: 'UI/Typography',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Styles: Story = { render: () => <TypeScale /> };

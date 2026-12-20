import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SearchOffIcon } from '@/ui/icons/icons';

import { StatusCard } from './StatusCard';

describe('StatusCard', () => {
  it('shows the title as a level 2 heading, with what goes under it', () => {
    render(
      <StatusCard icon={SearchOffIcon} title="No chapters match">
        <p>Clear the search.</p>
      </StatusCard>,
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'No chapters match' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Clear the search.')).toBeInTheDocument();
  });

  it('makes the title a level 1 heading for a whole page', () => {
    render(<StatusCard icon={SearchOffIcon} title="Page not found" headingLevel={1} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it('passes other props to the card, such as its role', () => {
    render(<StatusCard icon={SearchOffIcon} title="Something went wrong" role="alert" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
  });
});

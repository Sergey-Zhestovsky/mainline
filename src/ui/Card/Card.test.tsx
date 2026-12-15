import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Card } from './Card';

describe('Card', () => {
  it('renders as the element it is given', () => {
    render(
      <ul>
        <Card render={<li />}>Sicilian Najdorf</Card>
      </ul>,
    );
    expect(screen.getByRole('listitem')).toHaveTextContent('Sicilian Najdorf');
  });
});

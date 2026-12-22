import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SideChip } from './SideChip';

describe('SideChip', () => {
  it("shows the side's name", () => {
    render(<SideChip side="both" />);
    expect(screen.getByText('Both')).toBeInTheDocument();
  });

  it('shows the given text instead of the name', () => {
    render(<SideChip side="black">You play Black</SideChip>);
    expect(screen.getByText('You play Black')).toBeInTheDocument();
    expect(screen.queryByText('Black')).not.toBeInTheDocument();
  });
});

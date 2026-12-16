import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SideChip } from './SideChip';

describe('SideChip', () => {
  it("shows the side's name", () => {
    render(<SideChip side="both" />);
    expect(screen.getByText('Both')).toBeInTheDocument();
  });
});

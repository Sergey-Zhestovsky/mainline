import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SideChip } from './SideChip';
import { ESideChipSide } from './SideChip.types';

describe('SideChip', () => {
  it("shows the side's name", () => {
    render(<SideChip side={ESideChipSide.Both} />);
    expect(screen.getByText('Both')).toBeInTheDocument();
  });
});

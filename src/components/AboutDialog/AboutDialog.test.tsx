import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SOURCE_URL, THIRD_PARTY_LICENSES_URL } from '@/utils/source-links';

import { AboutDialog } from './AboutDialog';

/** Renders the dialog open and returns it. */
const renderDialog = () => {
  render(<AboutDialog open onOpenChange={() => {}} />);
  return screen.getByRole('dialog', { name: 'About Mainline' });
};

describe('AboutDialog', () => {
  it('links to the source code, the license and the third-party licenses', () => {
    const dialog = renderDialog();

    expect(within(dialog).getByRole('link', { name: 'Source code on GitHub' })).toHaveAttribute(
      'href',
      SOURCE_URL,
    );
    expect(within(dialog).getByRole('link', { name: 'License: GPL-3.0' })).toHaveAttribute(
      'href',
      `${SOURCE_URL}/blob/main/LICENSE`,
    );
    expect(within(dialog).getByRole('link', { name: 'Third-party licenses' })).toHaveAttribute(
      'href',
      THIRD_PARTY_LICENSES_URL,
    );
  });

  it('opens every link in a new tab', () => {
    const links = within(renderDialog()).getAllByRole('link');

    expect(links).toHaveLength(3);

    for (const link of links) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noreferrer');
    }
  });
});

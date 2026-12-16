import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Alert } from './Alert';
import { EAlertTone } from './Alert.types';

describe('Alert', () => {
  it('is announced as a status with its title and body', () => {
    render(
      <Alert tone={EAlertTone.Error} title="Not the move">
        Try again.
      </Alert>,
    );
    const alert = screen.getByRole('status');
    expect(alert).toHaveTextContent('Not the move');
    expect(alert).toHaveTextContent('Try again.');
  });

  it('can be made assertive', () => {
    render(<Alert role="alert" title="Import failed" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Import failed');
  });
});

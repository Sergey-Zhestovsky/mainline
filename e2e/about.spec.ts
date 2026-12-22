import { expect, test } from './support/test';

test.describe('About dialog', () => {
  test('links to the source code, the license and the third-party licenses', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'About' }).click();
    const dialog = page.getByRole('dialog', { name: 'About Mainline' });

    await expect(dialog.getByRole('link')).toHaveText([
      'Source code on GitHub',
      'License: GPL-3.0',
      'Third-party licenses',
    ]);
    await expect(dialog.getByRole('link', { name: 'Third-party licenses' })).toHaveAttribute(
      'href',
      '/third-party-licenses.txt',
    );
  });

  test('ships the third-party license notices with the build', async ({ request }) => {
    const response = await request.get('/third-party-licenses.txt');

    expect(response.ok()).toBe(true);
    expect(response.headers()['content-type']).toContain('text/plain');

    const text = await response.text();

    expect(text).toContain('Mainline is free software under the GNU GPL v3.');
    expect(text).toContain('@lichess-org/chessground');
    expect(text).toContain('chessops');
    expect(text).toContain('GPL-3.0');
    expect(text).toContain('@fontsource-variable/inter');
    expect(text).toContain('Tatiana chess pieces, by sadsnake1');
  });
});

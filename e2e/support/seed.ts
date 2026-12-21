import fs from 'node:fs';
import path from 'node:path';

import { expect, type Page } from '@playwright/test';

import type { HomePage } from './home-page';

/** A target side as stored and written in a backup. */
export type TSide = 'white' | 'black' | 'both';

/** One chapter of a backup file. Every field but name, side and pgn may be left out. */
export interface IBackupChapter {
  id?: string;
  name: string;
  side: TSide;
  pgn: string;
  createdAt?: string;
  updatedAt?: string;
}

/** The settings a backup carries. */
export interface IBackupSettings {
  sound: boolean;
  replyDelayMs: number;
  animation: 'off' | 'normal' | 'fast';
  moveHints: boolean;
  comments: boolean;
}

/** What to put in a backup file built by buildBackup(). */
export interface IBackupInput {
  chapters: IBackupChapter[];
  settings?: Partial<IBackupSettings>;
  version?: number;
}

/** What to fill in the Import PGN dialog. */
export interface IImportInput {
  pgn: string;
  /** The chapter name. When left out, the name the PGN suggests is kept. */
  name?: string;
  side?: 'White' | 'Black' | 'Both';
}

const FIXTURES_DIR = path.join(import.meta.dirname, '..', '..', 'fixtures');

/** The settings a new install starts with. */
export const DEFAULT_SETTINGS: IBackupSettings = {
  sound: true,
  replyDelayMs: 500,
  animation: 'normal',
  moveHints: true,
  comments: true,
};

/** Short PGNs with a known number of lines. */
export const PGN = {
  /** One line: 1.e4 e5. */
  oneLine: '1. e4 e5 *',
  /** One line, from a different first move: 1.d4 d5. */
  otherLine: '1. d4 d5 *',
  /** Two lines: 1.e4 e5 and 1.e4 c5. */
  twoLines: '1. e4 e5 (1... c5) *',
  /** Four lines after 1.e4: e5, c5, e6 and c6. */
  fourLines: '1. e4 e5 (1... c5) (1... e6) (1... c6) *',
  /** Five lines after 1.e4. */
  fiveLines: '1. e4 e5 (1... c5) (1... e6) (1... c6) (1... d5) *',
  /** Six lines after 1.e4. */
  sixLines: '1. e4 e5 (1... c5) (1... e6) (1... c6) (1... d5) (1... Nf6) *',
  /** Two lines, 1.e4 e5 and 1.d4 d5, with 1.e4 also written as a variation of its own. */
  repeatedMove: '1. e4 (1. e4) (1. d4 d5) e5 *',
} as const;

/** Reads a PGN from fixtures/pgn. */
export const readPgnFixture = (name: string) => {
  return fs.readFileSync(path.join(FIXTURES_DIR, 'pgn', `${name}.pgn`), 'utf8');
};

/** Reads the expected result of a PGN fixture. */
export const readPgnExpected = (name: string) => {
  const text = fs.readFileSync(path.join(FIXTURES_DIR, 'pgn', `${name}.expected.json`), 'utf8');
  return JSON.parse(text) as { lines?: unknown[]; error?: string };
};

/** Reads a backup file from fixtures/backup, as text. */
export const readBackupFixture = (name: string) => {
  return fs.readFileSync(path.join(FIXTURES_DIR, 'backup', `${name}.json`), 'utf8');
};

/** Builds the text of a backup file, in the format the app writes. */
export const buildBackup = ({ chapters, settings, version = 1 }: IBackupInput) => {
  const backup = {
    format: 'chess-drill-backup',
    version,
    exportedAt: new Date().toISOString(),
    appVersion: '0.0.0',
    settings: { ...DEFAULT_SETTINGS, ...settings },
    chapters,
  };

  return JSON.stringify(backup, null, 2);
};

/** Chooses a file in the Backup menu's Import backup picker. */
export const chooseBackupFile = async (home: HomePage, text: string, name = 'backup.json') => {
  const chooser = home.page.waitForEvent('filechooser');
  await home.clickBackupMenuItem('Import backup');

  await (
    await chooser
  ).setFiles({
    name,
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
};

/**
 * Restores a backup through the Backup menu, confirming the replace if the app asks, and waits
 * until it is done.
 */
export const restoreBackup = async (home: HomePage, input: IBackupInput) => {
  await chooseBackupFile(home, buildBackup(input));

  const restored = home.toast('Backup restored');
  const replace = home.confirmDialog.getByRole('button', { name: 'Replace' });
  await expect(restored.or(replace)).toBeVisible();

  if (await replace.isVisible()) await replace.click();
  // Home renders only the rows near the screen, so the count line says when every chapter is in.
  const count = input.chapters.length;
  if (count === 0) await expect(home.rowNames).toHaveCount(0);
  else await expect(home.countLine).toHaveText(new RegExp(`^${count} chapters? · `));

  // Closed, so the test's own toasts are the only ones on screen. The button is hidden from
  // assistive tech, which reaches the toast by keyboard instead.
  await restored.locator('button[aria-label="Dismiss"]').click();
  await expect(restored).toBeHidden();
};

/** Pastes a PGN into the Import PGN dialog and continues to the step that shows its drills. */
export const readPgnInDialog = async (home: HomePage, pgn: string) => {
  await home.addChapterButton.click();
  await home.importDialog.getByLabel('PGN text').fill(pgn);
  await home.importDialog.getByRole('button', { name: 'Continue' }).click();
};

/** Imports a chapter through the Import PGN dialog and waits until it is listed. */
export const importChapter = async (home: HomePage, { pgn, name, side }: IImportInput) => {
  await readPgnInDialog(home, pgn);

  const nameField = home.importDialog.getByRole('textbox', { name: /Chapter name/ });
  if (name !== undefined) await nameField.fill(name);
  if (side) await home.importDialog.getByRole('button', { name: side, exact: true }).click();

  const savedName = name ?? (await nameField.inputValue());
  await home.importDialog.getByRole('button', { name: 'Save chapter' }).click();
  await expect(home.importDialog).toBeHidden();
  await expect(home.row(savedName.trim())).toBeVisible();
};

/**
 * Writes a row straight into the app's IndexedDB, skipping the app's checks. Use it to plant a
 * corrupt row. Reload the page afterwards, since the app doesn't see writes made outside it.
 */
export const putRawRow = async (page: Page, store: string, row: unknown) => {
  await page.evaluate(
    async ({ storeName, value }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('mainline');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        transaction.objectStore(storeName).put(value);
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });

      db.close();
    },
    { storeName: store, value: row },
  );
};

/**
 * Changes fields of a stored row straight in the app's IndexedDB, skipping the app's checks. Use
 * it to plant a PGN the app would refuse. Reload the page afterwards.
 */
export const patchRawRow = async (
  page: Page,
  store: string,
  id: string,
  patch: Record<string, unknown>,
) => {
  await page.evaluate(
    async ({ storeName, key, changes }) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('mainline');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });

      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(storeName, 'readwrite');
        const objectStore = transaction.objectStore(storeName);
        const request = objectStore.get(key);

        request.onsuccess = () => {
          objectStore.put({ ...(request.result as object), ...changes });
        };

        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
      });

      db.close();
    },
    { storeName: store, key: id, changes: patch },
  );
};

/** Formats a date the way Home's Added column shows it, such as "2 Dec 2026". */
export const formatAddedDate = (date: Date) => {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

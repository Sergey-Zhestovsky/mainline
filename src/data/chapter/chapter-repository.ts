import type { MainlineDatabase } from '../database';
import { RepositoryError, ERepositoryErrorCode } from '../errors';
import { readRow, validateRow } from '../validate';
import { chapterRecordSchema, chapterWriteSchema } from './chapter.schema';
import {
  type IChapterList,
  type TChapterPatch,
  type IChapterRecord,
  type TChapterWrite,
  type TChapterRestore,
} from './chapter.types';

/** Stores chapters in the database's chapters table. */
export class ChapterRepository {
  /**
   * Builds a chapters row: checked against the schema its reads use, which also normalizes the
   * name, then given the name's key. Every row written is built here. Throws RepositoryError
   * InvalidData.
   */
  private static buildRecord(fields: Omit<IChapterRecord, 'nameKey'>): IChapterRecord {
    const row = validateRow(chapterWriteSchema, fields);
    return { ...row, nameKey: ChapterRepository.toNameKey(row.name) };
  }

  /**
   * Builds the key two checked names are compared by: "Najdorf  Line" and "najdorf line" match.
   * Lowercased without a locale, so the stored key doesn't change with the browser's language.
   */
  private static toNameKey(name: string) {
    return name.normalize('NFC').trim().replaceAll(/\s+/g, ' ').toLowerCase();
  }

  /** Reads rows, leaving out the ones that fail validation. */
  private static readRecords(rows: readonly unknown[]) {
    return rows.flatMap((row) => readRow(chapterRecordSchema, row) ?? []);
  }

  constructor(private readonly db: MainlineDatabase) {}

  /** Lists every readable chapter, and counts the rows that could not be read. */
  async list(): Promise<IChapterList> {
    return this.db.run(async () => {
      const rows = await this.db.chapters.toArray();
      const chapters = ChapterRepository.readRecords(rows);
      return { chapters, unreadableCount: rows.length - chapters.length };
    });
  }

  /**
   * Tells whether a chapter other than the one with `exceptId` already has this name, compared as
   * the unique name index compares it. Looks the name up by that index, so it needs no chapter
   * list. A row that cannot be read counts too: it still holds its name in the index.
   */
  async isNameTaken(name: string, exceptId?: string): Promise<boolean> {
    const key = ChapterRepository.toNameKey(name);

    return this.db.run(async () => {
      const row = await this.db.chapters.where('nameKey').equals(key).first();
      return row !== undefined && row.id !== exceptId;
    });
  }

  /** Gets a chapter by id; undefined if there is none, or its row cannot be read. */
  async get(id: string): Promise<IChapterRecord | undefined> {
    return this.db.run(async () => readRow(chapterRecordSchema, await this.db.chapters.get(id)));
  }

  /** Finds the readable chapters that share at least one line key with `keys`, each once. */
  async findByLineKeys(keys: readonly string[]): Promise<IChapterRecord[]> {
    return this.db.run(async () => {
      if (keys.length === 0) return [];
      const rows = await this.db.chapters.where('lineKeys').anyOf(keys).distinct().toArray();
      return ChapterRepository.readRecords(rows);
    });
  }

  /**
   * Saves a new chapter. Throws RepositoryError: InvalidData, DuplicateName, StorageFull.
   */
  async create(write: TChapterWrite): Promise<IChapterRecord> {
    const now = Date.now();
    const record = ChapterRepository.buildRecord({
      ...write,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    });

    await this.db.run(() => this.db.chapters.add(record));
    return record;
  }

  /**
   * Changes a chapter. Throws RepositoryError: NotFound, InvalidData, DuplicateName,
   * StorageFull.
   */
  async update(id: string, patch: TChapterPatch): Promise<IChapterRecord> {
    return this.db.run(() => {
      return this.db.transaction('rw', this.db.chapters, async () => {
        const current = readRow(chapterRecordSchema, await this.db.chapters.get(id));

        if (!current) {
          throw new RepositoryError(ERepositoryErrorCode.NotFound, `No chapter has the id ${id}.`);
        }

        const record = ChapterRepository.buildRecord({
          ...current,
          ...patch.content,
          name: patch.name ?? current.name,
          side: patch.side ?? current.side,
          updatedAt: Math.max(Date.now(), current.updatedAt),
        });

        await this.db.chapters.put(record);
        return record;
      });
    });
  }

  /** Deletes a chapter for good. */
  async remove(id: string): Promise<void> {
    return this.db.run(() => this.db.chapters.delete(id));
  }

  /**
   * Replaces every chapter with these, keeping their ids and times.
   */
  async replaceAll(chapters: readonly TChapterRestore[]): Promise<void> {
    return this.db.run(async () => {
      const records = chapters.map((chapter) => ChapterRepository.buildRecord(chapter));

      await this.db.transaction('rw', this.db.chapters, async () => {
        await this.db.chapters.clear();
        await this.db.chapters.bulkAdd(records);
      });
    });
  }
}

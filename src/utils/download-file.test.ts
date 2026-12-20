import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadFile, toFileName } from './download-file';

describe('download-file', () => {
  describe('toFileName', () => {
    it('drops the characters file systems refuse and collapses the spaces left', () => {
      expect(toFileName('Sicilian: 6.Be3 / 6.Bg5?')).toBe('Sicilian 6.Be3 6.Bg5');
    });

    it('drops every character file systems refuse', () => {
      expect(toFileName('a<b>c:d"e/f\\g|h?i*j')).toBe('abcdefghij');
    });

    it('names an empty result "chapter"', () => {
      expect(toFileName('?/*')).toBe('chapter');
    });
  });

  describe('downloadFile', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('clicks a download link to a blob of the content', () => {
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      URL.createObjectURL = vi.fn(() => 'blob:pgn');
      URL.revokeObjectURL = vi.fn();

      downloadFile('Najdorf.pgn', '1. e4 c5 *', 'application/x-chess-pgn');

      const link = click.mock.contexts[0] as HTMLAnchorElement;
      expect(link.download).toBe('Najdorf.pgn');
      expect(link.href).toBe('blob:pgn');
      expect(vi.mocked(URL.createObjectURL).mock.calls[0]![0]).toBeInstanceOf(Blob);
    });
  });
});

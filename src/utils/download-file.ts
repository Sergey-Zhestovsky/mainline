/**
 * Characters that Windows, macOS or Linux refuse in a file name. Control characters are left out,
 * since names never hold them.
 */
const UNSAFE_FILE_NAME_CHARS = /[\\/:*?"<>|]/g;

/**
 * Turns a chapter name into a safe file name without the extension. Drops the characters file
 * systems refuse and collapses the spaces left behind. An empty result becomes "chapter".
 */
export const toFileName = (text: string) => {
  return text.replace(UNSAFE_FILE_NAME_CHARS, '').replace(/\s+/g, ' ').trim() || 'chapter';
};

/** Saves text as a file through the browser's download. */
export const downloadFile = (fileName: string, content: string, type = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Revoked on the next task, once the browser has started the download.
  setTimeout(() => URL.revokeObjectURL(url), 0);
};

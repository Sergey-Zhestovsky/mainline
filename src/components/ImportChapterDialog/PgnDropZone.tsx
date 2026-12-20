import { useRef, useState, type DragEvent } from 'react';

import { Button } from '@/ui/Button/Button';
import { UploadIcon } from '@/ui/icons/icons';
import { cn } from '@/utils/cn';

export interface IPgnDropZoneProps {
  /** Called with the file the user dropped or chose. */
  onFile: (file: File) => void;
  /** Turns off dropping and choosing. */
  disabled?: boolean;
}

/** The file types the file picker offers: PGN files, and plain text files that may hold PGN. */
const PGN_FILE_TYPES = '.pgn,application/x-chess-pgn,application/vnd.chess-pgn,text/plain';

/** Renders an area to drop a .pgn file on, with a button that opens the file picker instead. */
export function PgnDropZone({ onFile, disabled = false }: IPgnDropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const allowDrop = (event: DragEvent) => {
    if (disabled || !event.dataTransfer.types.includes('Files')) return;
    event.preventDefault();
    setIsDragOver(true);
  };

  const drop = (event: DragEvent) => {
    event.preventDefault();
    setIsDragOver(false);

    const file = event.dataTransfer.files[0];
    if (file && !disabled) onFile(file);
  };

  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-center gap-4 rounded border-[1.5px] border-dashed border-muted p-6 text-center transition-colors duration-150',
        isDragOver && 'border-accent bg-chip',
      )}
      onDragEnter={allowDrop}
      onDragOver={allowDrop}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={drop}
    >
      <UploadIcon size={24} className="text-muted" />
      <p className="m-0 text-body">Or drop a .pgn file here</p>
      <Button variant="secondary" disabled={disabled} onClick={() => inputRef.current?.click()}>
        Choose file
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={PGN_FILE_TYPES}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Cleared, so choosing the same file again still fires a change.
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </div>
  );
}

import { describeDrillEnd } from '@/core/pgn/notation';
import type { IDrill } from '@/core/pgn/types';
import { ETargetSide } from '@/core/training/types';
import type { IChapterRecord } from '@/data/chapter/chapter.types';
import { toFileName } from '@/utils/download-file';

/** How many of a drill's last moves its file name shows. They tell a chapter's drills apart. */
const FILE_NAME_MOVE_COUNT = 2;

/**
 * Names the file a drill is exported to: the chapter name and the drill's last moves, such as
 * "Sicilian Najdorf - 10.Bd3 Nbd7 11.Qe2.pgn".
 */
export const toDrillFileName = (chapterName: string, drill: IDrill) => {
  const moves = describeDrillEnd(drill, FILE_NAME_MOVE_COUNT).text;
  return `${toFileName(chapterName)} - ${toFileName(moves)}.pgn`;
};

/** Puts Black at the bottom of a board when the chapter trains Black. */
export const readBoardOrientation = (chapter: Pick<IChapterRecord, 'side'>) => {
  return chapter.side === ETargetSide.Black ? 'black' : 'white';
};

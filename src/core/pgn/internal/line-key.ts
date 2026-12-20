// The line key identifies a line across the whole app and is stored by later features. How it is
// computed must never change. Golden tests in line-key.test.ts pin it.
//
// key = FNV-1a 64(extractFen4(startFen) + '|' + uci.join(' ')), as 16 lowercase hex characters.

const FNV_OFFSET = 0xcbf29ce484222325n;
const FNV_PRIME = 0x100000001b3n;
const MASK_64 = 0xffffffffffffffffn;

const encoder = new TextEncoder();

/**
 * The running FNV-1a state of a key whose text is not finished yet. FNV-1a reads its input in one
 * pass, so a line's key can be carried down the move tree instead of rehashing every line.
 */
export type TLineKeyState = bigint;

const updateHash = (state: TLineKeyState, text: string) => {
  let hash = state;

  for (const byte of encoder.encode(text)) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK_64;
  }

  return hash;
};

const formatHex = (state: TLineKeyState) => state.toString(16).padStart(16, '0');

/** Hashes the UTF-8 bytes of `text` with 64-bit FNV-1a, as 16 lowercase hex characters. */
export const hashFnv1a64 = (text: string) => formatHex(updateHash(FNV_OFFSET, text));

/**
 * Keeps the first four FEN fields: pieces, side to move, castling and en passant. Move counters are
 * left out, so they never make two identical lines differ.
 */
export const extractFen4 = (fen: string) => fen.trim().split(/\s+/).slice(0, 4).join(' ');

/** Starts a line's key from its start position, before any move. */
export const startLineKey = (startFen: string) =>
  updateHash(FNV_OFFSET, `${extractFen4(startFen)}|`);

/**
 * Adds one move to a line's key. `uci` is lowercase, with castling as the king's two-square move
 * (e1g1) and a lowercase promotion piece (e7e8q). Moves are separated by one space.
 */
export const extendLineKey = (state: TLineKeyState, uci: string, isFirstMove: boolean) => {
  return updateHash(state, isFirstMove ? uci : ` ${uci}`);
};

/** Writes a finished key state as the 16-character line key. */
export const finishLineKey = formatHex;

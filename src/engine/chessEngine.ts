export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'pvp' | 'ai';

export interface Piece {
  type: PieceType;
  color: Color;
}

export interface Square {
  r: number;
  c: number;
}

export interface CastlingRights {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface Move {
  from: Square;
  to: Square;
  piece: Piece;
  captured?: Piece;
  promotion?: PieceType;
  isCastle?: 'K' | 'Q';
  isEnPassant?: boolean;
}

export interface MoveRecord {
  move: Move;
  notation: string;
  wasCheck: boolean;
  wasCheckmate: boolean;
}

export type GameStatus =
  | 'playing'
  | 'check'
  | 'checkmate'
  | 'stalemate'
  | 'draw_insufficient'
  | 'draw_fifty';

export interface GameState {
  board: (Piece | null)[][];
  turn: Color;
  castling: CastlingRights;
  enPassant: Square | null;
  halfMoveClock: number;
  fullMoveNumber: number;
  history: MoveRecord[];
  capturedByWhite: Piece[];
  capturedByBlack: Piece[];
  status: GameStatus;
  winner: Color | null;
}

export interface EducationalHint {
  move: Move;
  title: string;
  explanation: string;
  category: 'checkmate' | 'capture' | 'defense' | 'check' | 'promotion' | 'unicorn' | 'castle' | 'develop';
}

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000,
};

export const PIECE_NAMES_AR: Record<PieceType, string> = {
  p: 'البيدق',
  n: 'اليونيكورن',
  b: 'الفيل',
  r: 'القلعة',
  q: 'الملكة',
  k: 'الملك',
};

export const FILE_LABELS_AR = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح'];
export const FILE_LABELS_EN = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export function createInitialGameState(): GameState {
  const board: (Piece | null)[][] = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );

  const backRank: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

  for (let c = 0; c < 8; c++) {
    board[0][c] = { type: backRank[c], color: 'b' };
    board[1][c] = { type: 'p', color: 'b' };
    board[6][c] = { type: 'p', color: 'w' };
    board[7][c] = { type: backRank[c], color: 'w' };
  }

  return {
    board,
    turn: 'w',
    castling: { wK: true, wQ: true, bK: true, bQ: true },
    enPassant: null,
    halfMoveClock: 0,
    fullMoveNumber: 1,
    history: [],
    capturedByWhite: [],
    capturedByBlack: [],
    status: 'playing',
    winner: null,
  };
}

export function cloneBoard(board: (Piece | null)[][]): (Piece | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function findKing(board: (Piece | null)[][], color: Color): Square | null {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p && p.color === color && p.type === 'k') {
        return { r, c };
      }
    }
  }
  return null;
}

export function isSquareAttacked(
  board: (Piece | null)[][],
  sq: Square,
  attackerColor: Color
): boolean {
  const { r, c } = sq;

  // Pawn attacks
  const pawnDir = attackerColor === 'w' ? 1 : -1; // square where attacking pawn sits
  for (const dc of [-1, 1]) {
    const pr = r + pawnDir;
    const pc = c + dc;
    if (inBounds(pr, pc)) {
      const p = board[pr][pc];
      if (p && p.color === attackerColor && p.type === 'p') return true;
    }
  }

  // Unicorn (Knight) attacks
  const jumps = [
    [-2, -1], [-2, 1], [-1, -2], [-1, 2],
    [1, -2], [1, 2], [2, -1], [2, 1],
  ];
  for (const [dr, dc] of jumps) {
    const nr = r + dr;
    const nc = c + dc;
    if (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p && p.color === attackerColor && p.type === 'n') return true;
    }
  }

  // King attacks
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const kr = r + dr;
      const kc = c + dc;
      if (inBounds(kr, kc)) {
        const p = board[kr][kc];
        if (p && p.color === attackerColor && p.type === 'k') return true;
      }
    }
  }

  // Orthogonal rays (Rook / Queen)
  const ortho = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dr, dc] of ortho) {
    let cr = r + dr;
    let cc = c + dc;
    while (inBounds(cr, cc)) {
      const p = board[cr][cc];
      if (p) {
        if (p.color === attackerColor && (p.type === 'r' || p.type === 'q')) {
          return true;
        }
        break;
      }
      cr += dr;
      cc += dc;
    }
  }

  // Diagonal rays (Bishop / Queen)
  const diag = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  for (const [dr, dc] of diag) {
    let cr = r + dr;
    let cc = c + dc;
    while (inBounds(cr, cc)) {
      const p = board[cr][cc];
      if (p) {
        if (p.color === attackerColor && (p.type === 'b' || p.type === 'q')) {
          return true;
        }
        break;
      }
      cr += dr;
      cc += dc;
    }
  }

  return false;
}

export function isInCheck(board: (Piece | null)[][], color: Color): boolean {
  const kingSq = findKing(board, color);
  if (!kingSq) return false;
  const opp: Color = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, kingSq, opp);
}

function getPseudoLegalMovesForSquare(
  state: GameState,
  r: number,
  c: number
): Move[] {
  const piece = state.board[r][c];
  if (!piece || piece.color !== state.turn) return [];

  const moves: Move[] = [];
  const opp: Color = piece.color === 'w' ? 'b' : 'w';

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    const startRow = piece.color === 'w' ? 6 : 1;
    const promoRow = piece.color === 'w' ? 0 : 7;

    // 1 step forward
    const r1 = r + dir;
    if (inBounds(r1, c) && !state.board[r1][c]) {
      if (r1 === promoRow) {
        for (const promo of ['q', 'n', 'r', 'b'] as PieceType[]) {
          moves.push({ from: { r, c }, to: { r: r1, c }, piece, promotion: promo });
        }
      } else {
        moves.push({ from: { r, c }, to: { r: r1, c }, piece });
        // 2 steps forward
        const r2 = r + dir * 2;
        if (r === startRow && inBounds(r2, c) && !state.board[r2][c]) {
          moves.push({ from: { r, c }, to: { r: r2, c }, piece });
        }
      }
    }

    // Diagonal captures & en passant
    for (const dc of [-1, 1]) {
      const nc = c + dc;
      if (!inBounds(r1, nc)) continue;
      const target = state.board[r1][nc];
      if (target && target.color === opp) {
        if (r1 === promoRow) {
          for (const promo of ['q', 'n', 'r', 'b'] as PieceType[]) {
            moves.push({
              from: { r, c },
              to: { r: r1, c: nc },
              piece,
              captured: target,
              promotion: promo,
            });
          }
        } else {
          moves.push({
            from: { r, c },
            to: { r: r1, c: nc },
            piece,
            captured: target,
          });
        }
      } else if (
        state.enPassant &&
        state.enPassant.r === r1 &&
        state.enPassant.c === nc
      ) {
        const epTarget = state.board[r][nc];
        if (epTarget && epTarget.color === opp && epTarget.type === 'p') {
          moves.push({
            from: { r, c },
            to: { r: r1, c: nc },
            piece,
            captured: epTarget,
            isEnPassant: true,
          });
        }
      }
    }
  } else if (piece.type === 'n') {
    // Unicorn L-shape jumps
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (!inBounds(nr, nc)) continue;
      const target = state.board[nr][nc];
      if (!target || target.color === opp) {
        moves.push({
          from: { r, c },
          to: { r: nr, c: nc },
          piece,
          captured: target || undefined,
        });
      }
    }
  } else if (piece.type === 'b' || piece.type === 'r' || piece.type === 'q') {
    const dirs: [number, number][] = [];
    if (piece.type === 'b' || piece.type === 'q') {
      dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
    }
    if (piece.type === 'r' || piece.type === 'q') {
      dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    }
    for (const [dr, dc] of dirs) {
      let nr = r + dr;
      let nc = c + dc;
      while (inBounds(nr, nc)) {
        const target = state.board[nr][nc];
        if (!target) {
          moves.push({ from: { r, c }, to: { r: nr, c: nc }, piece });
        } else {
          if (target.color === opp) {
            moves.push({
              from: { r, c },
              to: { r: nr, c: nc },
              piece,
              captured: target,
            });
          }
          break;
        }
        nr += dr;
        nc += dc;
      }
    }
  } else if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const target = state.board[nr][nc];
        if (!target || target.color === opp) {
          moves.push({
            from: { r, c },
            to: { r: nr, c: nc },
            piece,
            captured: target || undefined,
          });
        }
      }
    }

    // Castling
    const homeRow = piece.color === 'w' ? 7 : 0;
    if (r === homeRow && c === 4 && !isSquareAttacked(state.board, { r, c }, opp)) {
      const canK = piece.color === 'w' ? state.castling.wK : state.castling.bK;
      const canQ = piece.color === 'w' ? state.castling.wQ : state.castling.bQ;

      // Kingside
      if (
        canK &&
        !state.board[homeRow][5] &&
        !state.board[homeRow][6] &&
        state.board[homeRow][7]?.type === 'r' &&
        state.board[homeRow][7]?.color === piece.color &&
        !isSquareAttacked(state.board, { r: homeRow, c: 5 }, opp) &&
        !isSquareAttacked(state.board, { r: homeRow, c: 6 }, opp)
      ) {
        moves.push({
          from: { r, c },
          to: { r: homeRow, c: 6 },
          piece,
          isCastle: 'K',
        });
      }

      // Queenside
      if (
        canQ &&
        !state.board[homeRow][3] &&
        !state.board[homeRow][2] &&
        !state.board[homeRow][1] &&
        state.board[homeRow][0]?.type === 'r' &&
        state.board[homeRow][0]?.color === piece.color &&
        !isSquareAttacked(state.board, { r: homeRow, c: 3 }, opp) &&
        !isSquareAttacked(state.board, { r: homeRow, c: 2 }, opp)
      ) {
        moves.push({
          from: { r, c },
          to: { r: homeRow, c: 2 },
          piece,
          isCastle: 'Q',
        });
      }
    }
  }

  return moves;
}

export function applyMoveToBoard(board: (Piece | null)[][], move: Move): (Piece | null)[][] {
  const next = cloneBoard(board);
  const movedPiece: Piece = move.promotion
    ? { type: move.promotion, color: move.piece.color }
    : { ...move.piece };

  next[move.from.r][move.from.c] = null;
  next[move.to.r][move.to.c] = movedPiece;

  if (move.isEnPassant) {
    next[move.from.r][move.to.c] = null;
  }

  if (move.isCastle === 'K') {
    const row = move.from.r;
    next[row][5] = next[row][7];
    next[row][7] = null;
  } else if (move.isCastle === 'Q') {
    const row = move.from.r;
    next[row][3] = next[row][0];
    next[row][0] = null;
  }

  return next;
}

export function getLegalMovesForSquare(state: GameState, r: number, c: number): Move[] {
  const pseudo = getPseudoLegalMovesForSquare(state, r, c);
  return pseudo.filter((move) => {
    const nextBoard = applyMoveToBoard(state.board, move);
    return !isInCheck(nextBoard, state.turn);
  });
}

export function getAllLegalMoves(state: GameState): Move[] {
  const all: Move[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (p && p.color === state.turn) {
        all.push(...getLegalMovesForSquare(state, r, c));
      }
    }
  }
  return all;
}

function hasInsufficientMaterial(board: (Piece | null)[][]): boolean {
  const whites: { type: PieceType; r: number; c: number }[] = [];
  const blacks: { type: PieceType; r: number; c: number }[] = [];

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p || p.type === 'k') continue;
      if (p.color === 'w') whites.push({ type: p.type, r, c });
      else blacks.push({ type: p.type, r, c });
    }
  }

  if (whites.length === 0 && blacks.length === 0) return true;
  if (
    whites.length === 1 &&
    blacks.length === 0 &&
    (whites[0].type === 'n' || whites[0].type === 'b')
  ) {
    return true;
  }
  if (
    blacks.length === 1 &&
    whites.length === 0 &&
    (blacks[0].type === 'n' || blacks[0].type === 'b')
  ) {
    return true;
  }
  if (
    whites.length === 1 &&
    blacks.length === 1 &&
    whites[0].type === 'b' &&
    blacks[0].type === 'b'
  ) {
    const wSq = (whites[0].r + whites[0].c) % 2;
    const bSq = (blacks[0].r + blacks[0].c) % 2;
    if (wSq === bSq) return true;
  }

  return false;
}

function formatMoveNotation(move: Move, isCheckNow: boolean, isMateNow: boolean): string {
  const file = FILE_LABELS_EN[move.to.c];
  const rank = 8 - move.to.r;
  let base = '';
  if (move.isCastle === 'K') {
    base = 'O-O';
  } else if (move.isCastle === 'Q') {
    base = 'O-O-O';
  } else {
    const pieceLetter = move.piece.type === 'p' ? '' : move.piece.type.toUpperCase();
    const captureMark = move.captured ? 'x' : '';
    const fromFile = move.piece.type === 'p' && move.captured ? FILE_LABELS_EN[move.from.c] : '';
    const promo = move.promotion ? `=${move.promotion.toUpperCase()}` : '';
    base = `${pieceLetter}${fromFile}${captureMark}${file}${rank}${promo}`;
  }
  if (isMateNow) return `${base}#`;
  if (isCheckNow) return `${base}+`;
  return base;
}

export function makeMove(state: GameState, move: Move, skipStatusEval = false): GameState {
  const nextBoard = applyMoveToBoard(state.board, move);
  const nextTurn: Color = state.turn === 'w' ? 'b' : 'w';

  const nextCastling: CastlingRights = { ...state.castling };
  if (move.piece.type === 'k') {
    if (move.piece.color === 'w') {
      nextCastling.wK = false;
      nextCastling.wQ = false;
    } else {
      nextCastling.bK = false;
      nextCastling.bQ = false;
    }
  }
  if (move.piece.type === 'r') {
    if (move.from.r === 7 && move.from.c === 7) nextCastling.wK = false;
    if (move.from.r === 7 && move.from.c === 0) nextCastling.wQ = false;
    if (move.from.r === 0 && move.from.c === 7) nextCastling.bK = false;
    if (move.from.r === 0 && move.from.c === 0) nextCastling.bQ = false;
  }
  if (move.captured?.type === 'r') {
    if (move.to.r === 7 && move.to.c === 7) nextCastling.wK = false;
    if (move.to.r === 7 && move.to.c === 0) nextCastling.wQ = false;
    if (move.to.r === 0 && move.to.c === 7) nextCastling.bK = false;
    if (move.to.r === 0 && move.to.c === 0) nextCastling.bQ = false;
  }

  let nextEnPassant: Square | null = null;
  if (move.piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
    nextEnPassant = {
      r: (move.from.r + move.to.r) / 2,
      c: move.from.c,
    };
  }

  const nextHalfMoveClock =
    move.piece.type === 'p' || move.captured ? 0 : state.halfMoveClock + 1;
  const nextFullMoveNumber =
    state.turn === 'b' ? state.fullMoveNumber + 1 : state.fullMoveNumber;

  const capturedByWhite = [...state.capturedByWhite];
  const capturedByBlack = [...state.capturedByBlack];
  if (move.captured) {
    if (state.turn === 'w') capturedByWhite.push(move.captured);
    else capturedByBlack.push(move.captured);
  }

  const nextState: GameState = {
    board: nextBoard,
    turn: nextTurn,
    castling: nextCastling,
    enPassant: nextEnPassant,
    halfMoveClock: nextHalfMoveClock,
    fullMoveNumber: nextFullMoveNumber,
    history: state.history,
    capturedByWhite,
    capturedByBlack,
    status: 'playing',
    winner: null,
  };

  if (skipStatusEval) {
    return nextState;
  }

  const inCheckNow = isInCheck(nextBoard, nextTurn);
  const legalResponses = getAllLegalMoves(nextState);

  let status: GameStatus = 'playing';
  let winner: Color | null = null;
  const isMateNow = inCheckNow && legalResponses.length === 0;

  if (isMateNow) {
    status = 'checkmate';
    winner = state.turn;
  } else if (legalResponses.length === 0) {
    status = 'stalemate';
  } else if (hasInsufficientMaterial(nextBoard)) {
    status = 'draw_insufficient';
  } else if (nextHalfMoveClock >= 100) {
    status = 'draw_fifty';
  } else if (inCheckNow) {
    status = 'check';
  }

  const notation = formatMoveNotation(move, inCheckNow, isMateNow);

  return {
    ...nextState,
    status,
    winner,
    history: [
      ...state.history,
      {
        move,
        notation,
        wasCheck: inCheckNow,
        wasCheckmate: isMateNow,
      },
    ],
  };
}

// Positional Piece-Square Tables (from White's perspective; mirrored for Black)
const PAWN_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5, 5, 10, 25, 25, 10, 5, 5],
  [0, 0, 0, 22, 22, 0, 0, 0],
  [5, -5, -10, 0, 0, -10, -5, 5],
  [5, 10, 10, -20, -20, 10, 10, 5],
  [0, 0, 0, 0, 0, 0, 0, 0],
];

const UNICORN_PST = [
  [-50, -40, -30, -30, -30, -30, -40, -50],
  [-40, -20, 0, 0, 0, 0, -20, -40],
  [-30, 0, 10, 15, 15, 10, 0, -30],
  [-30, 5, 15, 20, 20, 15, 5, -30],
  [-30, 0, 15, 20, 20, 15, 0, -30],
  [-30, 5, 10, 15, 15, 10, 5, -30],
  [-40, -20, 0, 5, 5, 0, -20, -40],
  [-50, -40, -30, -30, -30, -30, -40, -50],
];

const BISHOP_PST = [
  [-20, -10, -10, -10, -10, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 10, 10, 5, 0, -10],
  [-10, 5, 5, 10, 10, 5, 5, -10],
  [-10, 0, 10, 10, 10, 10, 0, -10],
  [-10, 10, 10, 10, 10, 10, 10, -10],
  [-10, 5, 0, 0, 0, 0, 5, -10],
  [-20, -10, -10, -10, -10, -10, -10, -20],
];

const ROOK_PST = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  [5, 10, 10, 10, 10, 10, 10, 5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [-5, 0, 0, 0, 0, 0, 0, -5],
  [0, 0, 0, 5, 5, 0, 0, 0],
];

const QUEEN_PST = [
  [-20, -10, -10, -5, -5, -10, -10, -20],
  [-10, 0, 0, 0, 0, 0, 0, -10],
  [-10, 0, 5, 5, 5, 5, 0, -10],
  [-5, 0, 5, 5, 5, 5, 0, -5],
  [0, 0, 5, 5, 5, 5, 0, -5],
  [-10, 5, 5, 5, 5, 5, 0, -10],
  [-10, 0, 5, 0, 0, 0, 0, -10],
  [-20, -10, -10, -5, -5, -10, -10, -20],
];

const KING_PST = [
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-30, -40, -40, -50, -50, -40, -40, -30],
  [-20, -30, -30, -40, -40, -30, -30, -20],
  [-10, -20, -20, -20, -20, -20, -20, -10],
  [20, 20, 0, 0, 0, 0, 20, 20],
  [20, 30, 10, 0, 0, 10, 30, 20],
];

function getPstBonus(type: PieceType, color: Color, r: number, c: number): number {
  const row = color === 'w' ? r : 7 - r;
  switch (type) {
    case 'p': return PAWN_PST[row][c];
    case 'n': return UNICORN_PST[row][c];
    case 'b': return BISHOP_PST[row][c];
    case 'r': return ROOK_PST[row][c];
    case 'q': return QUEEN_PST[row][c];
    case 'k': return KING_PST[row][c];
  }
}

export function evaluateBoard(board: (Piece | null)[][]): number {
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + getPstBonus(p.type, p.color, r, c);
      score += p.color === 'w' ? val : -val;
    }
  }
  return score;
}

function orderMoves(moves: Move[]): Move[] {
  return [...moves].sort((a, b) => {
    const scoreMove = (m: Move) => {
      let s = 0;
      if (m.captured) {
        s += 10 * PIECE_VALUES[m.captured.type] - PIECE_VALUES[m.piece.type];
      }
      if (m.promotion) {
        s += PIECE_VALUES[m.promotion];
      }
      if (m.isCastle) s += 60;
      return s;
    };
    return scoreMove(b) - scoreMove(a);
  });
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  maximizingWhite: boolean
): number {
  const legal = getAllLegalMoves(state);
  if (legal.length === 0) {
    if (isInCheck(state.board, state.turn)) {
      return state.turn === 'w' ? -100000 - depth : 100000 + depth;
    }
    return 0; // Stalemate
  }
  if (depth === 0) {
    return evaluateBoard(state.board);
  }

  const ordered = orderMoves(legal);

  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of ordered) {
      const next = makeMove(state, move, true);
      const ev = minimax(next, depth - 1, alpha, beta, false);
      if (ev > maxEval) maxEval = ev;
      if (ev > alpha) alpha = ev;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of ordered) {
      const next = makeMove(state, move, true);
      const ev = minimax(next, depth - 1, alpha, beta, true);
      if (ev < minEval) minEval = ev;
      if (ev < beta) beta = ev;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

export function getBestAIMove(state: GameState, difficulty: Difficulty): Move | null {
  const legal = getAllLegalMoves(state);
  if (legal.length === 0) return null;

  // In AI promotion, filter redundant minor promotions unless knight mate
  const filtered = legal.filter((m) => !m.promotion || m.promotion === 'q' || m.promotion === 'n');
  const candidates = orderMoves(filtered.length > 0 ? filtered : legal);
  const maximizing = state.turn === 'w';

  if (difficulty === 'easy') {
    // Score at depth 1 and pick randomly among top 35% friendly moves so kids can learn & win
    const scored = candidates.map((m) => {
      const next = makeMove(state, m, true);
      const score = evaluateBoard(next.board) + (Math.random() * 80 - 40);
      return { move: m, score };
    });
    scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));
    const topPoolSize = Math.max(1, Math.min(4, Math.ceil(scored.length * 0.35)));
    return scored[Math.floor(Math.random() * topPoolSize)].move;
  }

  const depth = difficulty === 'medium' ? 1 : 2; // +1 ply inside minimax -> total 2 or 3 plies
  let bestMove = candidates[0];
  let bestVal = maximizing ? -Infinity : Infinity;

  for (const move of candidates) {
    const next = makeMove(state, move, true);
    const val = minimax(next, depth, -Infinity, Infinity, !maximizing);
    if (maximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }

  return bestMove;
}

export function isDestinationDangerous(state: GameState, move: Move): boolean {
  const nextBoard = applyMoveToBoard(state.board, move);
  const opp: Color = state.turn === 'w' ? 'b' : 'w';
  const targetAttacked = isSquareAttacked(nextBoard, move.to, opp);
  if (!targetAttacked) return false;

  // If we captured something of equal or higher value, it's a fair trade, not a pure blunder
  if (move.captured && PIECE_VALUES[move.captured.type] >= PIECE_VALUES[move.piece.type]) {
    return false;
  }
  return true;
}

export function getEducationalHint(state: GameState): EducationalHint | null {
  const legal = getAllLegalMoves(state);
  if (legal.length === 0) return null;

  const filtered = legal.filter((m) => !m.promotion || m.promotion === 'q' || m.promotion === 'n');
  const candidates = orderMoves(filtered.length > 0 ? filtered : legal);
  const maximizing = state.turn === 'w';
  const opp: Color = state.turn === 'w' ? 'b' : 'w';

  let bestMove = candidates[0];
  let bestVal = maximizing ? -Infinity : Infinity;

  for (const move of candidates) {
    const next = makeMove(state, move, true);
    const val = minimax(next, 2, -Infinity, Infinity, !maximizing);
    if (maximizing ? val > bestVal : val < bestVal) {
      bestVal = val;
      bestMove = move;
    }
  }

  // Analyze WHY this move is smart in kid-friendly Arabic
  const afterState = makeMove(state, bestMove, false);
  const pieceName = PIECE_NAMES_AR[bestMove.piece.type];
  const sqLabel = `${FILE_LABELS_AR[bestMove.to.c]}${8 - bestMove.to.r}`;

  if (afterState.status === 'checkmate') {
    return {
      move: bestMove,
      category: 'checkmate',
      title: 'فرصة كش مات!',
      explanation: `حرّك ${pieceName} إلى المربع (${sqLabel}) لتحقيق كش مات والفوز بالمباراة فوراً!`,
    };
  }

  if (bestMove.promotion) {
    return {
      move: bestMove,
      category: 'promotion',
      title: 'ترقية البيدق!',
      explanation: `وصّل البيدق إلى المربع (${sqLabel}) ليتحول إلى ملكة قوية تساعدك على الفوز.`,
    };
  }

  if (bestMove.captured) {
    const capturedName = PIECE_NAMES_AR[bestMove.captured.type];
    const nextBoard = applyMoveToBoard(state.board, bestMove);
    const isDefended = isSquareAttacked(nextBoard, bestMove.to, opp);
    if (!isDefended) {
      return {
        move: bestMove,
        category: 'capture',
        title: `أكل ${capturedName} مجاناً!`,
        explanation: `${capturedName} الخصم غير محمية الآن! استخدم ${pieceName} لأكلها في (${sqLabel}) دون خسارة.`,
      };
    }
    if (PIECE_VALUES[bestMove.captured.type] > PIECE_VALUES[bestMove.piece.type]) {
      return {
        move: bestMove,
        category: 'capture',
        title: 'مقايضة رابحة!',
        explanation: `أكل ${capturedName} بواسطة ${pieceName} صفقة رائعة لأنك تكسب قطعة أقوى!`,
      };
    }
    return {
      move: bestMove,
      category: 'capture',
      title: 'التقاط قطعة',
      explanation: `حرّك ${pieceName} لأكل ${capturedName} في المربع (${sqLabel}) وتقليص قوة الخصم.`,
    };
  }

  if (afterState.status === 'check') {
    return {
      move: bestMove,
      category: 'check',
      title: 'كش ملك ذكي!',
      explanation: `انقل ${pieceName} إلى (${sqLabel}) لتهديد ملك الخصم وإجباره على التحرك أو الدفاع.`,
    };
  }

  // Check if the moved piece was currently under attack
  if (isSquareAttacked(state.board, bestMove.from, opp)) {
    return {
      move: bestMove,
      category: 'defense',
      title: `إنقاذ ${pieceName}!`,
      explanation: `قطعتك (${pieceName}) كانت مهددة بالأكل! تحريكها إلى (${sqLabel}) ينقذها ويحافظ على قوتك.`,
    };
  }

  if (bestMove.isCastle) {
    return {
      move: bestMove,
      category: 'castle',
      title: 'تبييت لحماية الملك!',
      explanation: 'هذه النقلة الخاصة تضع الملك في مكان آمن في الزاوية وتُخرج القلعة إلى وسط المعركة.',
    };
  }

  if (bestMove.piece.type === 'n') {
    return {
      move: bestMove,
      category: 'unicorn',
      title: 'قفزة اليونيكورن السحرية!',
      explanation: `اليونيكورن يقفز على شكل حرف L إلى (${sqLabel}) ليسيطر على وسط الرقعة ويهاجم عدة مربعات.`,
    };
  }

  const isCenter =
    bestMove.to.r >= 2 && bestMove.to.r <= 5 && bestMove.to.c >= 2 && bestMove.to.c <= 5;
  if (isCenter) {
    return {
      move: bestMove,
      category: 'develop',
      title: 'السيطرة على الوسط!',
      explanation: `تحريك ${pieceName} إلى (${sqLabel}) يمنح قطعك مساحة أكبر للتحرك والهجوم لاحقاً.`,
    };
  }

  return {
    move: bestMove,
    category: 'develop',
    title: 'خطوة تطوير ذكية',
    explanation: `انقل ${pieceName} إلى المربع (${sqLabel}) لتحسين موقع قطعك والاستعداد للهجوم.`,
  };
}

export interface SmartMoveReward {
  stars: number;
  badgeTitle: string;
  reason: string;
}

export function evaluateSmartMoveReward(
  prevState: GameState,
  move: Move,
  nextState: GameState
): SmartMoveReward | null {
  const opp: Color = move.piece.color === 'w' ? 'b' : 'w';
  const pieceName = PIECE_NAMES_AR[move.piece.type];

  if (nextState.status === 'checkmate') {
    return {
      stars: 5,
      badgeTitle: 'بطل الكش مات!',
      reason: 'أنهيت المباراة بنقلة عبقرية لا يُرد عليها!',
    };
  }

  if (move.promotion) {
    return {
      stars: 3,
      badgeTitle: 'ترقية البطل!',
      reason: 'نجحت في إيصال البيدق لنهاية الرقعة وترقيته.',
    };
  }

  // Check if Unicorn created a fork (attacks 2+ valuable enemy pieces)
  if (move.piece.type === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    let threatenedValuables = 0;
    for (const [dr, dc] of jumps) {
      const tr = move.to.r + dr;
      const tc = move.to.c + dc;
      if (inBounds(tr, tc)) {
        const target = nextState.board[tr][tc];
        if (target && target.color === opp && PIECE_VALUES[target.type] >= 300) {
          threatenedValuables++;
        }
      }
    }
    if (threatenedValuables >= 2 && !isSquareAttacked(nextState.board, move.to, opp)) {
      return {
        stars: 3,
        badgeTitle: 'شوكة اليونيكورن!',
        reason: 'قفزة سحرية تهدد قطعتين مهمتين للخصم في وقت واحد!',
      };
    }
  }

  if (move.captured) {
    const isLandingAttacked = isSquareAttacked(nextState.board, move.to, opp);
    if (!isLandingAttacked) {
      return {
        stars: 2,
        badgeTitle: 'صائد القطع!',
        reason: `التقطت ${PIECE_NAMES_AR[move.captured.type]} بدون أن تخسر قطعتك.`,
      };
    }
    if (PIECE_VALUES[move.captured.type] > PIECE_VALUES[move.piece.type]) {
      return {
        stars: 2,
        badgeTitle: 'مقايضة ذكية!',
        reason: `أكلت ${PIECE_NAMES_AR[move.captured.type]} بقطعة أقل قيمة.`,
      };
    }
  }

  if (nextState.status === 'check' && !isSquareAttacked(nextState.board, move.to, opp)) {
    return {
      stars: 2,
      badgeTitle: 'هجوم شجاع!',
      reason: 'وضعت ملك الخصم في حالة كش مع الحفاظ على أمان قطعتك.',
    };
  }

  if (move.isCastle) {
    return {
      stars: 2,
      badgeTitle: 'حارس الملك!',
      reason: 'حميت الملك بالتبييت وأدخلت القلعة إلى اللعب.',
    };
  }

  // Rescued an attacked valuable piece onto a safe square
  if (
    move.piece.type !== 'p' &&
    isSquareAttacked(prevState.board, move.from, opp) &&
    !isSquareAttacked(nextState.board, move.to, opp)
  ) {
    return {
      stars: 2,
      badgeTitle: 'إنقاذ ذكي!',
      reason: `أنقذت ${pieceName} من الخطر إلى مربع آمن.`,
    };
  }

  // Good center development with Unicorn or Bishop in opening
  const inCenter = move.to.r >= 2 && move.to.r <= 5 && move.to.c >= 2 && move.to.c <= 5;
  if (
    prevState.fullMoveNumber <= 10 &&
    (move.piece.type === 'n' || move.piece.type === 'b') &&
    inCenter &&
    !isSquareAttacked(nextState.board, move.to, opp)
  ) {
    return {
      stars: 1,
      badgeTitle: 'سيطرة على الوسط!',
      reason: `نشّطت ${pieceName} في وسط الرقعة بأمان.`,
    };
  }

  return null;
}

export interface SandboxArrow {
  from: Square;
  to: Square;
  kind: 'drag' | 'pattern' | 'unicorn';
}

export function getSandboxPatternArrows(piece: Piece, sq: Square): SandboxArrow[] {
  const arrows: SandboxArrow[] = [];
  const { r, c } = sq;

  if (piece.type === 'n') {
    const jumps = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2], [1, 2], [2, -1], [2, 1],
    ];
    for (const [dr, dc] of jumps) {
      const nr = r + dr;
      const nc = c + dc;
      if (inBounds(nr, nc)) {
        arrows.push({ from: sq, to: { r: nr, c: nc }, kind: 'unicorn' });
      }
    }
    return arrows;
  }

  if (piece.type === 'k') {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (inBounds(nr, nc)) {
          arrows.push({ from: sq, to: { r: nr, c: nc }, kind: 'pattern' });
        }
      }
    }
    return arrows;
  }

  if (piece.type === 'p') {
    const dir = piece.color === 'w' ? -1 : 1;
    if (inBounds(r + dir, c)) {
      const furthest = inBounds(r + dir * 2, c) ? { r: r + dir * 2, c } : { r: r + dir, c };
      arrows.push({ from: sq, to: furthest, kind: 'pattern' });
    }
    for (const dc of [-1, 1]) {
      if (inBounds(r + dir, c + dc)) {
        arrows.push({ from: sq, to: { r: r + dir, c: c + dc }, kind: 'pattern' });
      }
    }
    return arrows;
  }

  const dirs: [number, number][] = [];
  if (piece.type === 'r' || piece.type === 'q') {
    dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
  }
  if (piece.type === 'b' || piece.type === 'q') {
    dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);
  }

  for (const [dr, dc] of dirs) {
    let nr = r + dr;
    let nc = c + dc;
    let lastValid: Square | null = null;
    while (inBounds(nr, nc)) {
      lastValid = { r: nr, c: nc };
      nr += dr;
      nc += dc;
    }
    if (lastValid) {
      arrows.push({ from: sq, to: lastValid, kind: 'pattern' });
    }
  }

  return arrows;
}

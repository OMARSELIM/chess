import {
  CastlingRights,
  Color,
  GameState,
  Move,
  Piece,
  PieceType,
  Square,
} from './chessEngine';

export type PuzzleCategoryId =
  | 'checkmate_tactics'
  | 'king_protection'
  | 'unicorn_magic';

export interface PuzzleCategoryMeta {
  id: PuzzleCategoryId;
  title: string;
  subtitle: string;
  accentColor: string;
}

export const PUZZLE_CATEGORIES: PuzzleCategoryMeta[] = [
  {
    id: 'checkmate_tactics',
    title: 'تكتيكات كش ملك',
    subtitle: 'حاصر ملك الخصم في نقلة واحدة',
    accentColor: '#E15B64',
  },
  {
    id: 'king_protection',
    title: 'مهمة حماية الملك',
    subtitle: 'أنقذ ملكك بالتبييت أو الصد أو الهروب',
    accentColor: '#10B981',
  },
  {
    id: 'unicorn_magic',
    title: 'سحر اليونيكورن والترقية',
    subtitle: 'قفزات ذكية وشوكات وترقية الأبطال',
    accentColor: '#5B4FE9',
  },
];

export interface ChessPuzzle {
  id: string;
  category: PuzzleCategoryId;
  title: string;
  subtitle: string;
  goalText: string;
  hintText: string;
  rewardStars: number;
  turn: Color;
  castling?: Partial<CastlingRights>;
  pieces: { r: number; c: number; type: PieceType; color: Color }[];
  solution: {
    from: Square;
    to: Square;
    promotion?: PieceType;
    requiresCheckmate?: boolean;
  };
}

export const BEGINNER_PUZZLES: ChessPuzzle[] = [
  // ==========================================
  // 1. تكتيكات كش ملك (Checkmate Tactics)
  // ==========================================
  {
    id: 'unicorn-smothered-mate',
    category: 'checkmate_tactics',
    title: 'قفزة اليونيكورن السحرية',
    subtitle: 'تكتيكات كش ملك · نقلة واحدة',
    goalText: 'حاصر الملك الأسود المحاط بقطعه وحقق «كش مات» بقفزة يونيكورن واحدة!',
    hintText: 'اقفز باليونيكورن من (e5) إلى المربع (f7) لتهديد الملك المحاصر خلف بيادقه.',
    rewardStars: 4,
    turn: 'w',
    pieces: [
      { r: 0, c: 7, type: 'k', color: 'b' },
      { r: 0, c: 6, type: 'r', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 1, c: 7, type: 'p', color: 'b' },
      { r: 3, c: 4, type: 'n', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 3, c: 4 },
      to: { r: 1, c: 5 },
      requiresCheckmate: true,
    },
  },
  {
    id: 'queen-bishop-mate',
    category: 'checkmate_tactics',
    title: 'تعاون الملكة والفيل',
    subtitle: 'تكتيكات كش ملك · نقلة واحدة',
    goalText: 'هاجم الملك الأسود بالملكة في المربع المحمي بالفيل لتحقق «كش مات»!',
    hintText: 'حرّك الملكة من (c5) إلى المربع (e7) أمام الملك مباشرة — الفيل يحميها!',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 4, type: 'k', color: 'b' },
      { r: 0, c: 3, type: 'r', color: 'b' },
      { r: 0, c: 5, type: 'b', color: 'b' },
      { r: 1, c: 3, type: 'p', color: 'b' },
      { r: 1, c: 5, type: 'p', color: 'b' },
      { r: 3, c: 2, type: 'q', color: 'w' },
      { r: 4, c: 1, type: 'b', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 3, c: 2 },
      to: { r: 1, c: 4 },
      requiresCheckmate: true,
    },
  },
  {
    id: 'back-rank-rook',
    category: 'checkmate_tactics',
    title: 'ضربة القلعة الحاسمة',
    subtitle: 'تكتيكات كش ملك · نقلة واحدة',
    goalText: 'استغل وجود البيادق أمام الملك الأسود وحقق «كش مات» بالقلعة في نقلة واحدة!',
    hintText: 'حرّك القلعة من (a4) إلى الصف الأخير في الزاوية (a8).',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 6, type: 'k', color: 'b' },
      { r: 1, c: 5, type: 'p', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 1, c: 7, type: 'p', color: 'b' },
      { r: 4, c: 0, type: 'r', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 4, c: 0 },
      to: { r: 0, c: 0 },
      requiresCheckmate: true,
    },
  },
  {
    id: 'queen-capture-mate',
    category: 'checkmate_tactics',
    title: 'مخلب الملكة الذكي',
    subtitle: 'تكتيكات كش ملك · نقلة واحدة',
    goalText: 'استخدم دعم الفيل الأبيض لتأكل البيدق بالملكة وتحقق «كش مات» فوراً!',
    hintText: 'حرّك الملكة من (f6) لتأكل البيدق في (g7) بحماية الفيل.',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 7, type: 'k', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 1, c: 7, type: 'p', color: 'b' },
      { r: 2, c: 5, type: 'q', color: 'w' },
      { r: 4, c: 3, type: 'b', color: 'w' },
      { r: 7, c: 6, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 2, c: 5 },
      to: { r: 1, c: 6 },
      requiresCheckmate: true,
    },
  },

  // ==========================================
  // 2. مهمة حماية الملك (King Protection Mission)
  // ==========================================
  {
    id: 'castle-to-safety',
    category: 'king_protection',
    title: 'التبييت إلى القلعة الآمنة',
    subtitle: 'مهمة حماية الملك · نقلة واحدة',
    goalText: 'الملك الأبيض في منتصف الرقعة! استخدم حركة «التبييت» لوضعه بأمان خلف البيادق.',
    hintText: 'اضغط على الملك في (e1) ثم حرّكه خطوتين نحو القلعة إلى المربع (g1).',
    rewardStars: 3,
    turn: 'w',
    castling: { wK: true },
    pieces: [
      { r: 0, c: 7, type: 'k', color: 'b' },
      { r: 1, c: 4, type: 'r', color: 'b' },
      { r: 4, c: 4, type: 'p', color: 'w' },
      { r: 6, c: 5, type: 'p', color: 'w' },
      { r: 6, c: 6, type: 'p', color: 'w' },
      { r: 6, c: 7, type: 'p', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
      { r: 7, c: 7, type: 'r', color: 'w' },
    ],
    solution: {
      from: { r: 7, c: 4 },
      to: { r: 7, c: 6 },
    },
  },
  {
    id: 'block-the-check',
    category: 'king_protection',
    title: 'درع اليونيكورن الواقي',
    subtitle: 'مهمة حماية الملك · نقلة واحدة',
    goalText: 'ملكك في حالة «كش» من القلعة السوداء! اقفز باليونيكورن ليسد الهجوم ويحمي الملك.',
    hintText: 'اقفز باليونيكورن من (c2) إلى المربع (e3) ليقف بين القلعة والملك.',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 7, type: 'k', color: 'b' },
      { r: 2, c: 4, type: 'r', color: 'b' },
      { r: 6, c: 2, type: 'n', color: 'w' },
      { r: 6, c: 3, type: 'p', color: 'w' },
      { r: 6, c: 5, type: 'p', color: 'w' },
      { r: 7, c: 3, type: 'r', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
      { r: 7, c: 5, type: 'r', color: 'w' },
    ],
    solution: {
      from: { r: 6, c: 2 },
      to: { r: 5, c: 4 },
    },
  },
  {
    id: 'capture-the-attacker',
    category: 'king_protection',
    title: 'اصطد المهاجم لحماية الملك',
    subtitle: 'مهمة حماية الملك · نقلة واحدة',
    goalText: 'الملكة السوداء تهدد ملكك! أنقذ الملك بالتقاط الملكة المهاجمة بضربة واحدة.',
    hintText: 'اقفز باليونيكورن من (e3) لتأكل الملكة المهاجمة في المربع (d1)!',
    rewardStars: 4,
    turn: 'w',
    pieces: [
      { r: 0, c: 4, type: 'k', color: 'b' },
      { r: 5, c: 4, type: 'n', color: 'w' },
      { r: 6, c: 5, type: 'p', color: 'w' },
      { r: 6, c: 6, type: 'p', color: 'w' },
      { r: 6, c: 7, type: 'p', color: 'w' },
      { r: 7, c: 3, type: 'q', color: 'b' },
      { r: 7, c: 6, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 5, c: 4 },
      to: { r: 7, c: 3 },
    },
  },
  {
    id: 'escape-to-safety',
    category: 'king_protection',
    title: 'البحث عن المربع الآمن',
    subtitle: 'مهمة حماية الملك · نقلة واحدة',
    goalText: 'قلعتا الخصم تحاصران خطوط الهجوم! حرّك الملك الأبيض إلى المربع الآمن الوحيد.',
    hintText: 'العمود (d) مراقب والعمود (e) تحت الهجوم — اهرب بالملك خطوة واحدة إلى (f1).',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 0, type: 'k', color: 'b' },
      { r: 1, c: 4, type: 'r', color: 'b' },
      { r: 2, c: 3, type: 'r', color: 'b' },
      { r: 6, c: 5, type: 'p', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 7, c: 4 },
      to: { r: 7, c: 5 },
    },
  },

  // ==========================================
  // 3. سحر اليونيكورن والترقية (Unicorn Magic & Promotion)
  // ==========================================
  {
    id: 'unicorn-leap-capture',
    category: 'unicorn_magic',
    title: 'صيد الملكة بالقفز',
    subtitle: 'سحر اليونيكورن · نقلة واحدة',
    goalText: 'اقفز باليونيكورن فوق البيادق لالتقاط ملكة الخصم غير المحمية!',
    hintText: 'اليونيكورن في (c4) يستطيع القفز فوق البيادق لأكل الملكة في (b6).',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 4, type: 'k', color: 'b' },
      { r: 1, c: 4, type: 'p', color: 'b' },
      { r: 2, c: 1, type: 'q', color: 'b' },
      { r: 3, c: 2, type: 'p', color: 'b' },
      { r: 3, c: 1, type: 'p', color: 'w' },
      { r: 4, c: 2, type: 'n', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 4, c: 2 },
      to: { r: 2, c: 1 },
    },
  },
  {
    id: 'unicorn-royal-fork',
    category: 'unicorn_magic',
    title: 'شوكة اليونيكورن الملكية',
    subtitle: 'سحر اليونيكورن · نقلة واحدة',
    goalText: 'اقفز باليونيكورن إلى مربع يهدد الملك والملكة السوداء في نفس اللحظة!',
    hintText: 'قفزة من (d3) إلى وسط الرقعة في (e5) تهدد الملك في (d7) والملكة في (f7) معاً!',
    rewardStars: 4,
    turn: 'w',
    pieces: [
      { r: 1, c: 2, type: 'p', color: 'b' },
      { r: 1, c: 3, type: 'k', color: 'b' },
      { r: 1, c: 5, type: 'q', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 5, c: 3, type: 'n', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 5, c: 3 },
      to: { r: 3, c: 4 },
    },
  },
  {
    id: 'pawn-promotion-mate',
    category: 'unicorn_magic',
    title: 'ترقية البيدق البطل',
    subtitle: 'سحر اليونيكورن والترقية · نقلة واحدة',
    goalText: 'أوصل البيدق الأبيض إلى نهاية الرقعة ورقّهِ إلى ملكة لتحقيق «كش مات»!',
    hintText: 'تقدم بالبيدق من (d7) إلى (d8) واختر الملكة!',
    rewardStars: 4,
    turn: 'w',
    pieces: [
      { r: 0, c: 6, type: 'k', color: 'b' },
      { r: 1, c: 5, type: 'p', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 1, c: 7, type: 'p', color: 'b' },
      { r: 1, c: 3, type: 'p', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 1, c: 3 },
      to: { r: 0, c: 3 },
      promotion: 'q',
      requiresCheckmate: true,
    },
  },
  {
    id: 'unicorn-win-rook',
    category: 'unicorn_magic',
    title: 'اصطياد القلعة السريع',
    subtitle: 'سحر اليونيكورن · نقلة واحدة',
    goalText: 'القلعة السوداء متقدمة بدون حماية كافية — اقفز باليونيكورن والتقطها!',
    hintText: 'اقفز باليونيكورن من (e4) فوق البيادق لتأكل القلعة في (f6).',
    rewardStars: 3,
    turn: 'w',
    pieces: [
      { r: 0, c: 6, type: 'k', color: 'b' },
      { r: 1, c: 5, type: 'p', color: 'b' },
      { r: 1, c: 6, type: 'p', color: 'b' },
      { r: 1, c: 7, type: 'p', color: 'b' },
      { r: 2, c: 5, type: 'r', color: 'b' },
      { r: 3, c: 4, type: 'p', color: 'b' },
      { r: 3, c: 5, type: 'p', color: 'w' },
      { r: 4, c: 4, type: 'n', color: 'w' },
      { r: 7, c: 4, type: 'k', color: 'w' },
    ],
    solution: {
      from: { r: 4, c: 4 },
      to: { r: 2, c: 5 },
    },
  },
];

export function getPuzzlesByCategory(category: PuzzleCategoryId): ChessPuzzle[] {
  return BEGINNER_PUZZLES.filter((p) => p.category === category);
}

export function getDailyPuzzleIndex(): number {
  const now = new Date();
  const daySeed = now.getFullYear() * 366 + now.getMonth() * 31 + now.getDate();
  return daySeed % BEGINNER_PUZZLES.length;
}

export function createPuzzleGameState(puzzle: ChessPuzzle): GameState {
  const board: (Piece | null)[][] = Array.from({ length: 8 }, () =>
    Array<Piece | null>(8).fill(null)
  );
  for (const p of puzzle.pieces) {
    board[p.r][p.c] = { type: p.type, color: p.color };
  }

  return {
    board,
    turn: puzzle.turn,
    castling: {
      wK: Boolean(puzzle.castling?.wK),
      wQ: Boolean(puzzle.castling?.wQ),
      bK: Boolean(puzzle.castling?.bK),
      bQ: Boolean(puzzle.castling?.bQ),
    },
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

export function isPuzzleMoveSolved(
  puzzle: ChessPuzzle,
  move: Move,
  nextState: GameState
): boolean {
  if (puzzle.solution.requiresCheckmate) {
    return nextState.status === 'checkmate';
  }
  return (
    move.from.r === puzzle.solution.from.r &&
    move.from.c === puzzle.solution.from.c &&
    move.to.r === puzzle.solution.to.r &&
    move.to.c === puzzle.solution.to.c &&
    (!puzzle.solution.promotion || move.promotion === puzzle.solution.promotion)
  );
}

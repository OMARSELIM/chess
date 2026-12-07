import { getPuzzlesByCategory, BEGINNER_PUZZLES } from './puzzles';

export type AchievementCategory = 'matches' | 'puzzles' | 'skills';

export type AchievementIconKind =
  | 'trophy'
  | 'flame'
  | 'shield'
  | 'swords'
  | 'unicorn'
  | 'crown'
  | 'sparkles'
  | 'star';

export interface PlayerStats {
  totalWins: number;
  currentWinStreak: number;
  bestWinStreak: number;
  unicornCaptures: number;
  smartMovesCount: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  icon: AchievementIconKind;
  accentColor: string;
  getProgress: (
    stats: PlayerStats,
    solvedPuzzleIds: string[]
  ) => { current: number; target: number; unlocked: boolean };
}

export interface AchievementStatus extends AchievementDefinition {
  current: number;
  target: number;
  unlocked: boolean;
  percent: number;
}

const STATS_STORAGE_KEY = 'unicorn_chess_player_stats';
const UNLOCKED_BADGES_STORAGE_KEY = 'unicorn_chess_unlocked_badges';

export const DEFAULT_PLAYER_STATS: PlayerStats = {
  totalWins: 0,
  currentWinStreak: 0,
  bestWinStreak: 0,
  unicornCaptures: 0,
  smartMovesCount: 0,
};

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PLAYER_STATS };
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      totalWins: Number(parsed.totalWins) || 0,
      currentWinStreak: Number(parsed.currentWinStreak) || 0,
      bestWinStreak: Number(parsed.bestWinStreak) || 0,
      unicornCaptures: Number(parsed.unicornCaptures) || 0,
      smartMovesCount: Number(parsed.smartMovesCount) || 0,
    };
  } catch {
    return { ...DEFAULT_PLAYER_STATS };
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function loadUnlockedBadgeIds(): string[] {
  try {
    const raw = localStorage.getItem(UNLOCKED_BADGES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function saveUnlockedBadgeIds(ids: string[]): void {
  try {
    localStorage.setItem(UNLOCKED_BADGES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

function countSolvedInCategory(
  category: 'checkmate_tactics' | 'king_protection' | 'unicorn_magic',
  solvedPuzzleIds: string[]
): { current: number; target: number } {
  const list = getPuzzlesByCategory(category);
  const current = list.filter((p) => solvedPuzzleIds.includes(p.id)).length;
  return { current, target: list.length };
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_victory',
    title: 'النصر الأول',
    description: 'حقق فوزك الأول في مباراة ضد الكمبيوتر.',
    category: 'matches',
    icon: 'trophy',
    accentColor: '#F59E0B',
    getProgress: (stats) => ({
      current: Math.min(stats.totalWins, 1),
      target: 1,
      unlocked: stats.totalWins >= 1,
    }),
  },
  {
    id: 'win_streak_5',
    title: 'سلسلة 5 انتصارات',
    description: 'فز في 5 مباريات متتالية ضد الكمبيوتر دون هزيمة.',
    category: 'matches',
    icon: 'flame',
    accentColor: '#E15B64',
    getProgress: (stats) => ({
      current: Math.min(stats.bestWinStreak, 5),
      target: 5,
      unlocked: stats.bestWinStreak >= 5,
    }),
  },
  {
    id: 'king_protection_master',
    title: 'حارس الملك الأمين',
    description: 'أنهِ جميع ألغاز فئة «مهمة حماية الملك» بنجاح.',
    category: 'puzzles',
    icon: 'shield',
    accentColor: '#10B981',
    getProgress: (_, solvedPuzzleIds) => {
      const { current, target } = countSolvedInCategory('king_protection', solvedPuzzleIds);
      return { current, target, unlocked: current >= target };
    },
  },
  {
    id: 'checkmate_tactician',
    title: 'صائد كش مات',
    description: 'أنهِ جميع ألغاز فئة «تكتيكات كش ملك» بالكامل.',
    category: 'puzzles',
    icon: 'swords',
    accentColor: '#E15B64',
    getProgress: (_, solvedPuzzleIds) => {
      const { current, target } = countSolvedInCategory('checkmate_tactics', solvedPuzzleIds);
      return { current, target, unlocked: current >= target };
    },
  },
  {
    id: 'unicorn_magic_master',
    title: 'ساحر اليونيكورن',
    description: 'أنهِ جميع ألغاز فئة «سحر اليونيكورن والترقية».',
    category: 'puzzles',
    icon: 'sparkles',
    accentColor: '#5B4FE9',
    getProgress: (_, solvedPuzzleIds) => {
      const { current, target } = countSolvedInCategory('unicorn_magic', solvedPuzzleIds);
      return { current, target, unlocked: current >= target };
    },
  },
  {
    id: 'all_puzzles_crown',
    title: 'بطل الألغاز الذهبي',
    description: 'أكمل جميع الألغاز الـ 12 في كل الفئات التدريبية.',
    category: 'puzzles',
    icon: 'crown',
    accentColor: '#D97706',
    getProgress: (_, solvedPuzzleIds) => {
      const target = BEGINNER_PUZZLES.length;
      const current = Math.min(solvedPuzzleIds.length, target);
      return { current, target, unlocked: current >= target };
    },
  },
  {
    id: 'unicorn_hunter',
    title: 'صياد اليونيكورن',
    description: 'التقط 5 قطع للخصم بقفزات اليونيكورن السحرية.',
    category: 'skills',
    icon: 'unicorn',
    accentColor: '#5B4FE9',
    getProgress: (stats) => ({
      current: Math.min(stats.unicornCaptures, 5),
      target: 5,
      unlocked: stats.unicornCaptures >= 5,
    }),
  },
  {
    id: 'smart_strategist',
    title: 'المفكر الذكي',
    description: 'اجمع 10 مكافآت للنقلات الذكية أو التبييت الآمن.',
    category: 'skills',
    icon: 'star',
    accentColor: '#F59E0B',
    getProgress: (stats) => ({
      current: Math.min(stats.smartMovesCount, 10),
      target: 10,
      unlocked: stats.smartMovesCount >= 10,
    }),
  },
];

export function evaluateAchievements(
  stats: PlayerStats,
  solvedPuzzleIds: string[]
): AchievementStatus[] {
  return ACHIEVEMENTS.map((def) => {
    const progress = def.getProgress(stats, solvedPuzzleIds);
    const percent =
      progress.target > 0
        ? Math.min(100, Math.round((progress.current / progress.target) * 100))
        : 0;
    return {
      ...def,
      ...progress,
      percent,
    };
  });
}

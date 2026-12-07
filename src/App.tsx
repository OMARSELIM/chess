import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Bot,
  Check,
  Clock,
  Compass,
  Crown,
  Eraser,
  Hourglass,
  Lightbulb,
  Move as MoveIcon,
  Pause,
  Play,
  Puzzle,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  Timer,
  Trash2,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundFx } from './audio/soundFx';
import {
  AchievementBadgeIcon,
  AchievementsModal,
} from './components/AchievementsModal';
import { ChessBoard } from './components/ChessBoard';
import { ChessPieceSvg } from './components/ChessPieces';
import { MoveEffectEvent } from './components/MoveEffectsLayer';
import { PieceGuideModal } from './components/PieceGuideModal';
import {
  AchievementStatus,
  evaluateAchievements,
  loadPlayerStats,
  loadUnlockedBadgeIds,
  PlayerStats,
  savePlayerStats,
  saveUnlockedBadgeIds,
} from './engine/achievements';
import {
  cloneBoard,
  Color,
  createInitialGameState,
  Difficulty,
  EducationalHint,
  evaluateSmartMoveReward,
  FILE_LABELS_AR,
  findKing,
  GameMode,
  GameState,
  getBestAIMove,
  getEducationalHint,
  getLegalMovesForSquare,
  getSandboxPatternArrows,
  makeMove,
  Move,
  PIECE_NAMES_AR,
  PIECE_VALUES,
  Piece,
  PieceType,
  SandboxArrow,
  SmartMoveReward,
  Square,
} from './engine/chessEngine';
import {
  BEGINNER_PUZZLES,
  createPuzzleGameState,
  getDailyPuzzleIndex,
  getPuzzlesByCategory,
  isPuzzleMoveSolved,
  PUZZLE_CATEGORIES,
  PuzzleCategoryId,
} from './engine/puzzles';

type ScreenState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';
type AppPlayMode = GameMode | 'puzzle' | 'sandbox';
type PuzzleSolveStatus = 'solving' | 'solved' | 'wrong';
type TimeChallengeMode = 'off' | 'per_move' | 'full_match';

interface UndoSnapshot {
  state: GameState;
  stars: { w: number; b: number };
}

const BACKDROP_IMAGE = '/src/assets/images/unicorn_chess_backdrop_1795869670142.jpg';

function sumMaterial(pieces: Piece[]): number {
  return pieces.reduce((acc, p) => acc + Math.round(PIECE_VALUES[p.type] / 100), 0);
}

function getRewardMilestoneTitle(stars: number): string {
  if (stars >= 12) return 'بطل اليونيكورن الذهبي';
  if (stars >= 7) return 'القائد الذكي';
  if (stars >= 3) return 'صديق اليونيكورن';
  return 'لاعب شجاع';
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const dailyPuzzleIdx = useMemo(() => getDailyPuzzleIndex(), []);
  const [screen, setScreen] = useState<ScreenState>('TITLE_MENU');
  const [gameMode, setGameMode] = useState<AppPlayMode>('ai');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [timeChallengeMode, setTimeChallengeMode] = useState<TimeChallengeMode>('off');
  const [perMoveSeconds, setPerMoveSeconds] = useState<number>(20);
  const [matchMinutes, setMatchMinutes] = useState<number>(3);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(20);
  const [timeExpired, setTimeExpired] = useState<boolean>(false);
  const [muted, setMuted] = useState(false);

  const [puzzleIndex, setPuzzleIndex] = useState<number>(dailyPuzzleIdx);
  const [selectedCategory, setSelectedCategory] = useState<PuzzleCategoryId>(
    BEGINNER_PUZZLES[dailyPuzzleIdx].category
  );
  const [puzzleStatus, setPuzzleStatus] = useState<PuzzleSolveStatus>('solving');
  const [totalPuzzleStars, setTotalPuzzleStars] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('unicorn_chess_puzzle_stars');
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });
  const [solvedPuzzleIds, setSolvedPuzzleIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('unicorn_chess_solved_puzzles');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [playerStars, setPlayerStars] = useState<{ w: number; b: number }>({ w: 0, b: 0 });
  const [lastReward, setLastReward] = useState<(SmartMoveReward & { color: Color }) | null>(null);
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [showSafetyWarnings, setShowSafetyWarnings] = useState(true);
  const [activeHint, setActiveHint] = useState<EducationalHint | null>(null);
  const [lastEffect, setLastEffect] = useState<MoveEffectEvent | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<Move[] | null>(null);
  const [coachMessage, setCoachMessage] = useState<string>(
    'ابدأ بتحريك بيدق الوسط أو اقفز باليونيكورن فوق القطع!'
  );
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isAchievementsOpen, setIsAchievementsOpen] = useState(false);
  const [focusedAchievementId, setFocusedAchievementId] = useState<string | null>(null);
  const [playerStats, setPlayerStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [unlockedBadgeIds, setUnlockedBadgeIds] = useState<string[]>(() => {
    const saved = loadUnlockedBadgeIds();
    const initialStats = loadPlayerStats();
    let initialSolved: string[] = [];
    try {
      const raw = localStorage.getItem('unicorn_chess_solved_puzzles');
      initialSolved = raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      initialSolved = [];
    }
    const alreadyEarned = evaluateAchievements(initialStats, initialSolved)
      .filter((a) => a.unlocked)
      .map((a) => a.id);
    const merged = Array.from(new Set([...saved, ...alreadyEarned]));
    if (merged.length !== saved.length) {
      saveUnlockedBadgeIds(merged);
    }
    return merged;
  });
  const [recentUnlockedBadge, setRecentUnlockedBadge] = useState<AchievementStatus | null>(null);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const achievements = useMemo(
    () => evaluateAchievements(playerStats, solvedPuzzleIds),
    [playerStats, solvedPuzzleIds]
  );
  const unlockedBadgesCount = useMemo(
    () => achievements.filter((a) => a.unlocked).length,
    [achievements]
  );

  // Detect newly unlocked badges after gameplay or puzzle updates
  useEffect(() => {
    const newlyUnlocked = achievements.filter(
      (a) => a.unlocked && !unlockedBadgeIds.includes(a.id)
    );
    if (newlyUnlocked.length === 0) return;

    const updatedIds = Array.from(
      new Set([...unlockedBadgeIds, ...newlyUnlocked.map((a) => a.id)])
    );
    setUnlockedBadgeIds(updatedIds);
    saveUnlockedBadgeIds(updatedIds);
    setRecentUnlockedBadge(newlyUnlocked[0]);
    soundFx.playReward();
  }, [achievements, unlockedBadgeIds]);

  // Auto-dismiss unlocked badge toast after a short celebration
  useEffect(() => {
    if (!recentUnlockedBadge) return;
    const timer = window.setTimeout(() => {
      setRecentUnlockedBadge(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [recentUnlockedBadge]);

  // Free Training Board (Sandbox) state
  const [sandboxLastArrow, setSandboxLastArrow] = useState<SandboxArrow | null>(null);
  const [showPatternArrows, setShowPatternArrows] = useState<boolean>(true);
  const [sandboxBrush, setSandboxBrush] = useState<{ type: PieceType; color: Color } | null>(null);
  const [sandboxEraser, setSandboxEraser] = useState<boolean>(false);

  const currentPuzzle = BEGINNER_PUZZLES[puzzleIndex] || BEGINNER_PUZZLES[0];

  const isGameEnded =
    gameMode !== 'sandbox' &&
    (timeExpired ||
      gameState.status === 'checkmate' ||
      gameState.status === 'stalemate' ||
      gameState.status === 'draw_insufficient' ||
      gameState.status === 'draw_fifty');

  const isAITurn = gameMode === 'ai' && gameState.turn === 'b' && !isGameEnded;
  const isTimeChallengeActive = gameMode === 'ai' && timeChallengeMode !== 'off';
  const totalTimerSeconds =
    timeChallengeMode === 'per_move' ? perMoveSeconds : matchMinutes * 60;
  const lowTimeThreshold = timeChallengeMode === 'per_move' ? 7 : 20;
  const isLowTime =
    isTimeChallengeActive &&
    screen === 'PLAYING' &&
    !isGameEnded &&
    remainingSeconds > 0 &&
    remainingSeconds <= lowTimeThreshold;
  const timerPercent =
    totalTimerSeconds > 0
      ? Math.max(0, Math.min(100, Math.round((remainingSeconds / totalTimerSeconds) * 100)))
      : 0;

  const legalMovesForSelected = useMemo(() => {
    if (!selectedSquare || screen !== 'PLAYING' || isAITurn) return [];
    if (gameMode === 'sandbox') return [];
    if (gameMode === 'puzzle' && puzzleStatus !== 'solving') return [];
    return getLegalMovesForSquare(gameState, selectedSquare.r, selectedSquare.c);
  }, [gameState, selectedSquare, screen, isAITurn, gameMode, puzzleStatus]);

  const sandboxArrows = useMemo(() => {
    if (gameMode !== 'sandbox' || screen !== 'PLAYING') return [];
    const list: SandboxArrow[] = [];
    if (showPatternArrows && selectedSquare) {
      const p = gameState.board[selectedSquare.r][selectedSquare.c];
      if (p) {
        list.push(...getSandboxPatternArrows(p, selectedSquare));
      }
    }
    if (sandboxLastArrow) {
      list.push(sandboxLastArrow);
    }
    return list;
  }, [gameMode, screen, showPatternArrows, selectedSquare, gameState.board, sandboxLastArrow]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFx.setMuted(next);
      return next;
    });
  }, []);

  const startPuzzleAt = useCallback((idx: number) => {
    const safeIdx = ((idx % BEGINNER_PUZZLES.length) + BEGINNER_PUZZLES.length) % BEGINNER_PUZZLES.length;
    const targetPuzzle = BEGINNER_PUZZLES[safeIdx];
    setPuzzleIndex(safeIdx);
    setSelectedCategory(targetPuzzle.category);
    setPuzzleStatus('solving');
    setGameState(createPuzzleGameState(targetPuzzle));
    setUndoStack([]);
    setLastReward(null);
    setSelectedSquare(null);
    setFlipped(false);
    setActiveHint(null);
    setLastEffect(null);
    setPendingPromotion(null);
    setCoachMessage(targetPuzzle.goalText);
    setScreen('PLAYING');
    soundFx.playSelect();
  }, []);

  const startCategoryPuzzle = useCallback(
    (category: PuzzleCategoryId) => {
      const catPuzzles = getPuzzlesByCategory(category);
      const firstUnsolved = catPuzzles.find((p) => !solvedPuzzleIds.includes(p.id));
      const target = firstUnsolved || catPuzzles[0];
      const idx = BEGINNER_PUZZLES.findIndex((p) => p.id === target.id);
      startPuzzleAt(idx >= 0 ? idx : 0);
    },
    [solvedPuzzleIds, startPuzzleAt]
  );

  const startNewGame = useCallback(() => {
    if (gameMode === 'puzzle') {
      startCategoryPuzzle(selectedCategory);
      return;
    }
    setGameState(createInitialGameState());
    setUndoStack([]);
    setPlayerStars({ w: 0, b: 0 });
    setLastReward(null);
    setSelectedSquare(null);
    setActiveHint(null);
    setLastEffect(null);
    setPendingPromotion(null);
    setSandboxLastArrow(null);
    setSandboxBrush(null);
    setSandboxEraser(false);
    setTimeExpired(false);
    setRemainingSeconds(
      timeChallengeMode === 'per_move' ? perMoveSeconds : matchMinutes * 60
    );
    setCoachMessage(
      gameMode === 'sandbox'
        ? 'اسحب وأفلت أي قطعة بحرية في أي مربع لمشاهدة مسار حركتها بالأسهم!'
        : 'ابدأ بتحريك بيدق الوسط أو اقفز باليونيكورن فوق القطع!'
    );
    setScreen('PLAYING');
    soundFx.playSelect();
  }, [
    gameMode,
    selectedCategory,
    startCategoryPuzzle,
    timeChallengeMode,
    perMoveSeconds,
    matchMinutes,
  ]);

  const executeMove = useCallback(
    (move: Move, currentState: GameState) => {
      const nextState = makeMove(currentState, move);

      if (gameMode === 'puzzle') {
        const solved = isPuzzleMoveSolved(currentPuzzle, move, nextState);
        setGameState(nextState);
        setSelectedSquare(null);
        setActiveHint(null);
        setPendingPromotion(null);

        if (solved) {
          setPuzzleStatus('solved');
          const alreadySolved = solvedPuzzleIds.includes(currentPuzzle.id);
          const starsEarned = currentPuzzle.rewardStars;
          if (!alreadySolved) {
            const nextTotal = totalPuzzleStars + starsEarned;
            const nextSolved = [...solvedPuzzleIds, currentPuzzle.id];
            setTotalPuzzleStars(nextTotal);
            setSolvedPuzzleIds(nextSolved);
            try {
              localStorage.setItem('unicorn_chess_puzzle_stars', String(nextTotal));
              localStorage.setItem('unicorn_chess_solved_puzzles', JSON.stringify(nextSolved));
            } catch {
              // ignore storage errors
            }
          }
          setPlayerStars((prev) => ({ ...prev, w: prev.w + starsEarned }));
          setLastReward({
            stars: starsEarned,
            badgeTitle: 'حل اللغز!',
            reason: `أحسنت! حللت "${currentPuzzle.title}" في نقلة واحدة!`,
            color: 'w',
          });
          const isPuzzleCheck = nextState.status === 'check' || nextState.status === 'checkmate';
          setLastEffect({
            id: Date.now() + Math.random(),
            from: move.from,
            to: move.to,
            isUnicorn: move.piece.type === 'n',
            isCapture: Boolean(move.captured),
            isStrongCapture: Boolean(move.captured && PIECE_VALUES[move.captured.type] >= 300),
            isCheck: isPuzzleCheck,
            checkedKingSq: isPuzzleCheck ? findKing(nextState.board, nextState.turn) : null,
            isCastle: false,
            isPromotion: Boolean(move.promotion),
            hasReward: true,
            calloutText: `+${starsEarned} نجوم! أحسنت!`,
          });
          soundFx.playPieceMove(move.piece.type);
          window.setTimeout(() => soundFx.playVictory(), 180);
          setCoachMessage(`رائع! حللت اللغز وحصلت على +${starsEarned} نجوم مكافأة!`);
        } else {
          setPuzzleStatus('wrong');
          setLastEffect({
            id: Date.now() + Math.random(),
            from: move.from,
            to: move.to,
            isUnicorn: move.piece.type === 'n',
            isCapture: Boolean(move.captured),
            isCheck: nextState.status === 'check',
            isCastle: false,
            isPromotion: Boolean(move.promotion),
            calloutText: 'حاول مرة أخرى!',
          });
          soundFx.playPieceMove(move.piece.type);
          setCoachMessage('ليست هذه النقلة المطلوبة! أعد المحاولة أو اضغط على التلميح الذكي.');
        }
        return;
      }

      const isHumanMove = gameMode === 'pvp' || move.piece.color === 'w';
      const earnedReward = isHumanMove
        ? evaluateSmartMoveReward(currentState, move, nextState)
        : null;

      // Update persistent achievement stats for human moves & AI match outcomes
      const capturedWithUnicorn = isHumanMove && move.piece.type === 'n' && Boolean(move.captured);
      const earnedSmartMove = Boolean(earnedReward);
      const isAiCheckmateWin =
        gameMode === 'ai' && nextState.status === 'checkmate' && nextState.winner === 'w';
      const isAiCheckmateLoss =
        gameMode === 'ai' && nextState.status === 'checkmate' && nextState.winner === 'b';

      if (capturedWithUnicorn || earnedSmartMove || isAiCheckmateWin || isAiCheckmateLoss) {
        setPlayerStats((prev) => {
          const nextStreak = isAiCheckmateWin
            ? prev.currentWinStreak + 1
            : isAiCheckmateLoss
            ? 0
            : prev.currentWinStreak;
          const nextStats: PlayerStats = {
            totalWins: prev.totalWins + (isAiCheckmateWin ? 1 : 0),
            currentWinStreak: nextStreak,
            bestWinStreak: Math.max(prev.bestWinStreak, nextStreak),
            unicornCaptures: prev.unicornCaptures + (capturedWithUnicorn ? 1 : 0),
            smartMovesCount: prev.smartMovesCount + (earnedSmartMove ? 1 : 0),
          };
          savePlayerStats(nextStats);
          return nextStats;
        });
      }

      setUndoStack((prev) => [...prev, { state: currentState, stars: playerStars }]);
      if (earnedReward) {
        setPlayerStars((prev) => ({
          ...prev,
          [move.piece.color]: prev[move.piece.color] + earnedReward.stars,
        }));
        setLastReward({ ...earnedReward, color: move.piece.color });
      }
      setGameState(nextState);
      setSelectedSquare(null);
      setActiveHint(null);
      setPendingPromotion(null);

      // Reset per-move countdown when player finishes their move
      if (
        gameMode === 'ai' &&
        move.piece.color === 'w' &&
        timeChallengeMode === 'per_move' &&
        nextState.status !== 'checkmate' &&
        nextState.status !== 'stalemate' &&
        nextState.status !== 'draw_insufficient' &&
        nextState.status !== 'draw_fifty'
      ) {
        setRemainingSeconds(perMoveSeconds);
      }

      const isUnicorn = move.piece.type === 'n';
      const isCapture = Boolean(move.captured);
      const isCheck = nextState.status === 'check' || nextState.status === 'checkmate';
      const isCastle = Boolean(move.isCastle);
      const isPromotion = Boolean(move.promotion);

      let calloutText: string | undefined;
      if (earnedReward) {
        calloutText = `+${earnedReward.stars} نجوم! ${earnedReward.badgeTitle}`;
      } else if (nextState.status === 'checkmate') {
        calloutText = 'كش مات!';
      } else if (isCheck) {
        calloutText = 'كش ملك!';
      } else if (isPromotion) {
        calloutText = 'ترقية رائعة!';
      } else if (isCastle) {
        calloutText = 'تبييت آمن!';
      } else if (isUnicorn && isCapture) {
        calloutText = 'قفزة والتقاط!';
      } else if (isUnicorn) {
        calloutText = 'قفزة سحرية!';
      } else if (isCapture && move.captured) {
        calloutText = `أكلت ${PIECE_NAMES_AR[move.captured.type]}!`;
      }

      const isStrongCapture = Boolean(
        move.captured && PIECE_VALUES[move.captured.type] >= 300
      );
      const checkedKingSq = isCheck ? findKing(nextState.board, nextState.turn) : null;

      setLastEffect({
        id: Date.now() + Math.random(),
        from: move.from,
        to: move.to,
        isUnicorn,
        isCapture,
        isStrongCapture,
        isCheck,
        checkedKingSq,
        isCastle,
        isPromotion,
        hasReward: Boolean(earnedReward),
        calloutText,
      });

      // Sound feedback: custom signature sound for each piece + layered event cues
      if (nextState.status === 'checkmate') {
        soundFx.playPieceMove(move.piece.type);
        window.setTimeout(() => soundFx.playVictory(), 180);
      } else if (isCastle) {
        soundFx.playCastle();
      } else {
        soundFx.playPieceMove(move.piece.type);
        if (earnedReward) {
          window.setTimeout(() => soundFx.playReward(), 160);
        } else if (isCheck) {
          window.setTimeout(() => soundFx.playCheck(), 150);
        } else if (isCapture) {
          window.setTimeout(() => soundFx.playCapture(), 120);
        }
      }

      // Dynamic educational coach tip
      if (nextState.status === 'checkmate') {
        setCoachMessage(
          nextState.winner === 'w'
            ? 'مبروك! حقق اللاعب الأبيض كش مات رائعاً!'
            : gameMode === 'ai'
            ? 'أحسنت المحاولة! فاز الكمبيوتر هذه المرة، جرّب مجدداً!'
            : 'مبروك! حقق اللاعب الأسود كش مات رائعاً!'
        );
        setScreen('GAME_OVER');
      } else if (
        nextState.status === 'stalemate' ||
        nextState.status === 'draw_insufficient' ||
        nextState.status === 'draw_fifty'
      ) {
        setCoachMessage('انتهت المباراة بالتعادل! أداء متوازن وذكي من الطرفين.');
        setScreen('GAME_OVER');
      } else if (isCheck) {
        setCoachMessage('كش ملك! يجب حماية الملك فوراً بتحريكه أو سد الهجوم.');
      } else if (isUnicorn) {
        setCoachMessage('رائع! اليونيكورن يقفز على شكل حرف L فوق أي قطعة في طريقه.');
      } else if (isCastle) {
        setCoachMessage('تبييت ممتاز! الملك الآن محمي خلف البيادق في الزاوية.');
      } else if (move.isEnPassant) {
        setCoachMessage('حركة ذكية (الأكل بالمرور)! حركة نادرة ومميزة بالبيدق.');
      } else if (isPromotion) {
        setCoachMessage('تهانينا! وصل البيدق للنهاية وحصل على ترقية قوية.');
      } else if (isCapture && move.captured) {
        setCoachMessage(`خطوة موفقة! التقطت ${PIECE_NAMES_AR[move.captured.type]} الخصم.`);
      } else {
        setCoachMessage(
          nextState.turn === 'w'
            ? 'دور الأبيض: فكر في حماية قطعك والسيطرة على الوسط.'
            : gameMode === 'ai'
            ? 'الكمبيوتر يفكر في نقلته التالية...'
            : 'دور الأسود: ابحث عن مربع آمن أو هجوم ذكي!'
        );
      }
    },
    [
      gameMode,
      playerStars,
      currentPuzzle,
      solvedPuzzleIds,
      totalPuzzleStars,
      timeChallengeMode,
      perMoveSeconds,
    ]
  );

  // Auto-reset puzzle position gently after a wrong attempt
  useEffect(() => {
    if (screen !== 'PLAYING' || gameMode !== 'puzzle' || puzzleStatus !== 'wrong') return;
    const timer = window.setTimeout(() => {
      setGameState(createPuzzleGameState(currentPuzzle));
      setPuzzleStatus('solving');
      setSelectedSquare(null);
      setLastEffect(null);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [screen, gameMode, puzzleStatus, currentPuzzle]);

  // AI Turn Execution
  useEffect(() => {
    if (screen !== 'PLAYING' || !isAITurn) return;

    const timer = window.setTimeout(() => {
      const aiMove = getBestAIMove(gameState, difficulty);
      if (aiMove) {
        executeMove(aiMove, gameState);
      }
    }, 620);

    return () => window.clearTimeout(timer);
  }, [screen, isAITurn, gameState, difficulty, executeMove]);

  // Time Challenge Countdown (runs on the player's turn in AI mode)
  useEffect(() => {
    if (
      screen !== 'PLAYING' ||
      !isTimeChallengeActive ||
      isGameEnded ||
      gameState.turn !== 'w' ||
      isGuideOpen ||
      isAchievementsOpen
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          return 0;
        }
        const next = prev - 1;
        if (next <= 5) {
          soundFx.playTimerTick(next <= 3);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    screen,
    isTimeChallengeActive,
    isGameEnded,
    gameState.turn,
    isGuideOpen,
    isAchievementsOpen,
  ]);

  // Handle Time Challenge expiry cleanly
  useEffect(() => {
    if (
      screen === 'PLAYING' &&
      isTimeChallengeActive &&
      remainingSeconds === 0 &&
      !timeExpired
    ) {
      setTimeExpired(true);
      setPendingPromotion(null);
      setCoachMessage(
        timeChallengeMode === 'per_move'
          ? 'انتهى وقت النقلة! حاول التفكير بسرعة في الجولة القادمة.'
          : 'انتهى وقت المباراة الكامل! أداء رائع، جرّب جولة جديدة لتتفوق على الزمن!'
      );
      soundFx.playTimeUp();
      setScreen('GAME_OVER');
    }
  }, [screen, isTimeChallengeActive, remainingSeconds, timeExpired, timeChallengeMode]);

  // Keyboard shortcuts: Enter/Space on Title Screen, Escape to Pause/Resume
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isGuideOpen || isAchievementsOpen) {
        if (e.key === 'Escape') {
          setIsGuideOpen(false);
          setIsAchievementsOpen(false);
        }
        return;
      }
      if (screen === 'TITLE_MENU' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startNewGame();
      } else if (screen === 'PLAYING' && e.key === 'Escape') {
        e.preventDefault();
        setScreen('PAUSED');
      } else if (screen === 'PAUSED' && e.key === 'Escape') {
        e.preventDefault();
        setScreen('PLAYING');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, isGuideOpen, isAchievementsOpen, startNewGame]);

  const handleSandboxMove = useCallback(
    (from: Square, to: Square) => {
      const piece = gameState.board[from.r][from.c];
      if (!piece) return;
      const nextBoard = cloneBoard(gameState.board);
      const captured = nextBoard[to.r][to.c];
      nextBoard[from.r][from.c] = null;
      nextBoard[to.r][to.c] = { ...piece };

      setGameState((prev) => ({
        ...prev,
        board: nextBoard,
      }));
      setSelectedSquare(to);
      setSandboxBrush(null);
      setSandboxEraser(false);
      setSandboxLastArrow({ from, to, kind: 'drag' });
      setLastEffect({
        id: Date.now() + Math.random(),
        from,
        to,
        isUnicorn: piece.type === 'n',
        isCapture: Boolean(captured),
        isCheck: false,
        isCastle: false,
        isPromotion: false,
        calloutText: `${PIECE_NAMES_AR[piece.type]} ← ${FILE_LABELS_AR[to.c]}${8 - to.r}`,
      });
      soundFx.playPieceMove(piece.type);
      setCoachMessage(
        `حرّكت ${PIECE_NAMES_AR[piece.type]} إلى (${FILE_LABELS_AR[to.c]}${8 - to.r}) — الأسهم الخضراء والذهبية توضح مسارات حركتها!`
      );
    },
    [gameState.board]
  );

  const handleSandboxPlacePiece = useCallback(
    (type: PieceType, color: Color, to: Square) => {
      const nextBoard = cloneBoard(gameState.board);
      nextBoard[to.r][to.c] = { type, color };
      setGameState((prev) => ({
        ...prev,
        board: nextBoard,
      }));
      setSelectedSquare(to);
      setSandboxLastArrow(null);
      setSandboxEraser(false);
      setLastEffect({
        id: Date.now() + Math.random(),
        from: to,
        to,
        isUnicorn: type === 'n',
        isCapture: false,
        isCheck: false,
        isCastle: false,
        isPromotion: false,
      });
      soundFx.playPieceMove(type);
      setCoachMessage(
        `أضفت ${PIECE_NAMES_AR[type]} على (${FILE_LABELS_AR[to.c]}${8 - to.r})! اسحبها الآن لأي مربع آخر.`
      );
    },
    [gameState.board]
  );

  const handleClearSandboxBoard = useCallback(() => {
    const emptyBoard: (Piece | null)[][] = Array.from({ length: 8 }, () =>
      Array<Piece | null>(8).fill(null)
    );
    setGameState((prev) => ({
      ...prev,
      board: emptyBoard,
    }));
    setSelectedSquare(null);
    setSandboxLastArrow(null);
    setLastEffect(null);
    soundFx.playSelect();
    setCoachMessage('تم إفراغ الرقعة! اسحب أي قطعة من الصندوق أو اضغط عليها لوضعها.');
  }, []);

  const handleSquareClick = useCallback(
    (r: number, c: number) => {
      if (screen !== 'PLAYING' || isAITurn || isGameEnded || pendingPromotion) return;

      if (gameMode === 'sandbox') {
        const clickedPiece = gameState.board[r][c];
        if (sandboxEraser) {
          if (clickedPiece) {
            const nextBoard = cloneBoard(gameState.board);
            nextBoard[r][c] = null;
            setGameState((prev) => ({ ...prev, board: nextBoard }));
            if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
              setSelectedSquare(null);
            }
            setSandboxLastArrow(null);
            soundFx.playSelect();
          }
          return;
        }
        if (sandboxBrush) {
          handleSandboxPlacePiece(sandboxBrush.type, sandboxBrush.color, { r, c });
          return;
        }
        if (selectedSquare) {
          if (selectedSquare.r === r && selectedSquare.c === c) {
            setSelectedSquare(null);
            return;
          }
          // If clicking another square while a piece is selected, move it freely!
          if (gameState.board[selectedSquare.r][selectedSquare.c]) {
            handleSandboxMove(selectedSquare, { r, c });
            return;
          }
        }
        if (clickedPiece) {
          setSelectedSquare({ r, c });
          soundFx.playSelect();
          setCoachMessage(
            `اخترت ${PIECE_NAMES_AR[clickedPiece.type]} — اسحبها أو اضغط على أي مربع لتحريكها بحرية!`
          );
        } else {
          setSelectedSquare(null);
        }
        return;
      }

      if (gameMode === 'puzzle' && puzzleStatus !== 'solving') return;

      const clickedPiece = gameState.board[r][c];

      // Check if clicking a valid target square for the currently selected piece
      if (selectedSquare) {
        const matchingMoves = legalMovesForSelected.filter(
          (m) => m.to.r === r && m.to.c === c
        );
        if (matchingMoves.length > 0) {
          if (matchingMoves.length > 1 && matchingMoves[0].promotion) {
            setPendingPromotion(matchingMoves);
            soundFx.playSelect();
          } else {
            executeMove(matchingMoves[0], gameState);
          }
          return;
        }
      }

      // Select own piece
      if (clickedPiece && clickedPiece.color === gameState.turn) {
        if (selectedSquare && selectedSquare.r === r && selectedSquare.c === c) {
          setSelectedSquare(null);
        } else {
          setSelectedSquare({ r, c });
          soundFx.playSelect();
        }
      } else {
        setSelectedSquare(null);
      }
    },
    [
      screen,
      isAITurn,
      isGameEnded,
      pendingPromotion,
      gameMode,
      puzzleStatus,
      sandboxEraser,
      sandboxBrush,
      gameState,
      selectedSquare,
      legalMovesForSelected,
      executeMove,
      handleSandboxMove,
      handleSandboxPlacePiece,
    ]
  );

  const handleRequestHint = useCallback(() => {
    if (screen !== 'PLAYING' || isAITurn || isGameEnded) return;
    if (gameMode === 'puzzle') {
      if (puzzleStatus !== 'solving') return;
      const fromPiece = gameState.board[currentPuzzle.solution.from.r][currentPuzzle.solution.from.c];
      if (!fromPiece) return;
      setActiveHint({
        move: {
          from: currentPuzzle.solution.from,
          to: currentPuzzle.solution.to,
          piece: fromPiece,
          promotion: currentPuzzle.solution.promotion,
        },
        category: 'checkmate',
        title: 'تلميح اللغز',
        explanation: currentPuzzle.hintText,
      });
      setSelectedSquare(currentPuzzle.solution.from);
      soundFx.playHint();
      return;
    }

    const hint = getEducationalHint(gameState);
    if (hint) {
      setActiveHint(hint);
      setSelectedSquare(hint.move.from);
      soundFx.playHint();
    }
  }, [screen, isAITurn, isGameEnded, gameMode, puzzleStatus, gameState, currentPuzzle]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0 || isAITurn) return;
    const stepsBack = gameMode === 'ai' && undoStack.length >= 2 ? 2 : 1;
    const targetIndex = undoStack.length - stepsBack;
    const restored = undoStack[targetIndex];
    setUndoStack((prev) => prev.slice(0, targetIndex));
    setGameState(restored.state);
    setPlayerStars(restored.stars);
    setLastReward(null);
    setSelectedSquare(null);
    setActiveHint(null);
    setLastEffect(null);
    setPendingPromotion(null);
    if (isTimeChallengeActive && timeChallengeMode === 'per_move') {
      setRemainingSeconds(perMoveSeconds);
    }
    setTimeExpired(false);
    setScreen('PLAYING');
    setCoachMessage('تم التراجع عن النقلة! جرّب خطوة مختلفة وتعلّم منها.');
    soundFx.playSelect();
  }, [undoStack, isAITurn, gameMode, isTimeChallengeActive, timeChallengeMode, perMoveSeconds]);

  const whiteScore = sumMaterial(gameState.capturedByWhite);
  const blackScore = sumMaterial(gameState.capturedByBlack);
  const whiteLead = whiteScore - blackScore;
  const blackLead = blackScore - whiteScore;

  // ==========================================
  // TITLE SCREEN
  // ==========================================
  if (screen === 'TITLE_MENU') {
    return (
      <div className="relative min-h-[100dvh] w-full overflow-hidden bg-[#FAF7F0] flex flex-col justify-between">
        {/* Illustrated Key-Art Backdrop */}
        <div className="absolute inset-0 pointer-events-none">
          {!backdropFailed ? (
            <img
              src={BACKDROP_IMAGE}
              alt="لوحة شطرنج خشبية مع قطعة اليونيكورن في حديقة مشمسة"
              referrerPolicy="no-referrer"
              onError={() => setBackdropFailed(true)}
              className="w-full h-full object-cover object-left lg:object-center opacity-35 sm:opacity-55 lg:opacity-95"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#F3EEE1] via-[#FAF7F0] to-[#E6EDD9]" />
          )}
          {/* Warm gradient scrim over right side in RTL for crisp readability */}
          <div className="absolute inset-0 bg-gradient-to-l from-[#FAF7F0]/95 via-[#FAF7F0]/88 to-[#FAF7F0]/25 lg:to-transparent" />
        </div>

        {/* Minimal Top Corner Action (Achievements + Guide + Mute) */}
        <div className="relative z-10 flex items-center justify-end gap-2.5 px-6 pt-5">
          <button
            type="button"
            onClick={() => {
              setFocusedAchievementId(null);
              setIsAchievementsOpen(true);
              soundFx.playSelect();
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF7]/90 border border-[#D8B994] text-sm font-bold text-[#2B2620] hover:bg-[#FFFDF7] transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <Award className="w-4 h-4 text-[#D97706]" />
            <span>أوسمة الإنجاز</span>
            <span className="text-xs text-[#92400E] tabular-nums">
              {unlockedBadgesCount}/{achievements.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFDF7]/90 border border-[#D8B994] text-sm font-bold text-[#2B2620] hover:bg-[#FFFDF7] transition-colors shadow-sm cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#5B4FE9]" />
            <span>تعلم حركة القطع</span>
          </button>
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="p-2.5 rounded-xl bg-[#FFFDF7]/90 border border-[#D8B994] text-[#2B2620] hover:bg-[#FFFDF7] transition-colors shadow-sm cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
        </div>

        {/* Main Title Lockup & Mode Selection in the Right Parchment Zone */}
        <main className="relative z-10 flex-1 flex items-center px-6 sm:px-10 lg:px-16 py-6">
          <div className="w-full max-w-lg space-y-6">
            {/* Bespoke Inline SVG Crest + Title Lockup */}
            <div className="space-y-3">
              <div className="inline-flex items-center gap-3">
                <div className="w-14 h-14 p-1.5 rounded-2xl bg-[#FFFDF7] border-2 border-[#D8B994] shadow-sm">
                  <ChessPieceSvg type="n" color="w" />
                </div>
                <span className="text-sm font-bold text-[#6E5C49]">
                  مغامرة الشطرنج السحرية للأطفال
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-extrabold text-[#2B2620] leading-[1.15] [text-wrap:balance]">
                شطرنج اليونيكورن
              </h1>
              <p className="text-base sm:text-lg text-[#4A4238] leading-relaxed max-w-md">
                تعلّم أساسيات الشطرنج خطوة بخطوة مع اليونيكورن الذي يقفز فوق القطع، ومؤثرات مبهجة، وتلميحات ذكية ترشدك لأفضل نقلة.
              </p>
            </div>

            {/* Game Mode Selection */}
            <div className="space-y-3 bg-[#FFFDF7]/92 border border-[#DFD5C0] rounded-2xl p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-bold text-[#2B2620]">اختر طريقة اللعب</p>
                {totalPuzzleStars > 0 && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706]" />
                    <span>رصيد التحديات: {totalPuzzleStars}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setGameMode('ai');
                    soundFx.playSelect();
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    gameMode === 'ai'
                      ? 'bg-[#5B4FE9] border-[#5B4FE9] text-white shadow-sm'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#2B2620] hover:border-[#B68F63]'
                  }`}
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span>ضد الكمبيوتر</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGameMode('pvp');
                    soundFx.playSelect();
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    gameMode === 'pvp'
                      ? 'bg-[#5B4FE9] border-[#5B4FE9] text-white shadow-sm'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#2B2620] hover:border-[#B68F63]'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>طفلان معاً</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGameMode('puzzle');
                    soundFx.playSelect();
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    gameMode === 'puzzle'
                      ? 'bg-[#F59E0B] border-[#D97706] text-[#2B2620] shadow-sm'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#2B2620] hover:border-[#B68F63]'
                  }`}
                >
                  <Puzzle className="w-4 h-4 shrink-0" />
                  <span>لغز اليوم</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGameMode('sandbox');
                    soundFx.playSelect();
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl border-2 text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                    gameMode === 'sandbox'
                      ? 'bg-[#10B981] border-[#059669] text-white shadow-sm'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#2B2620] hover:border-[#B68F63]'
                  }`}
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>رقعة التدريب</span>
                </button>
              </div>

              {/* AI Difficulty & Time Challenge Selector */}
              {gameMode === 'ai' && (
                <div className="pt-1 space-y-3">
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-[#6E5C49]">مستوى ذكاء الكمبيوتر</p>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'easy', label: 'مبسط للأطفال' },
                          { id: 'medium', label: 'متوسط' },
                          { id: 'hard', label: 'تحدي ذكي' },
                        ] as { id: Difficulty; label: string }[]
                      ).map((lvl) => (
                        <button
                          key={lvl.id}
                          type="button"
                          onClick={() => {
                            setDifficulty(lvl.id);
                            soundFx.playSelect();
                          }}
                          className={`py-2.5 px-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            difficulty === lvl.id
                              ? 'bg-[#E15B64] border-[#E15B64] text-white'
                              : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#4A4238] hover:border-[#B68F63]'
                          }`}
                        >
                          {lvl.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Challenge Selector */}
                  <div className="space-y-2 pt-1 border-t border-[#ECE5D3]">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6E5C49]">
                        <Timer className="w-3.5 h-3.5 text-[#D97706]" />
                        <span>تحدي الوقت</span>
                      </span>
                      {timeChallengeMode !== 'off' && (
                        <span className="text-[11px] font-bold text-[#B45309] tabular-nums">
                          {timeChallengeMode === 'per_move'
                            ? `${perMoveSeconds} ثانية لكل حركة`
                            : `${matchMinutes} دقائق للمباراة`}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          { id: 'off', label: 'بدون مؤقت' },
                          { id: 'per_move', label: 'لكل حركة' },
                          { id: 'full_match', label: 'للمباراة' },
                        ] as { id: TimeChallengeMode; label: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setTimeChallengeMode(opt.id);
                            soundFx.playSelect();
                          }}
                          className={`py-2 px-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            timeChallengeMode === opt.id
                              ? 'bg-[#F59E0B] border-[#D97706] text-[#2B2620] shadow-sm'
                              : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#4A4238] hover:border-[#B68F63]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {timeChallengeMode === 'per_move' && (
                      <div className="grid grid-cols-3 gap-2">
                        {[15, 20, 30].map((secs) => (
                          <button
                            key={secs}
                            type="button"
                            onClick={() => {
                              setPerMoveSeconds(secs);
                              soundFx.playSelect();
                            }}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold border tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                              perMoveSeconds === secs
                                ? 'bg-[#FEF6E6] border-[#F59E0B] text-[#92400E]'
                                : 'bg-[#FAF7F0] border-[#E5DEC9] text-[#6E5C49] hover:border-[#B68F63]'
                            }`}
                          >
                            {secs} ثانية
                          </button>
                        ))}
                      </div>
                    )}

                    {timeChallengeMode === 'full_match' && (
                      <div className="grid grid-cols-3 gap-2">
                        {[2, 3, 5].map((mins) => (
                          <button
                            key={mins}
                            type="button"
                            onClick={() => {
                              setMatchMinutes(mins);
                              soundFx.playSelect();
                            }}
                            className={`py-1.5 px-2 rounded-lg text-xs font-bold border tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                              matchMinutes === mins
                                ? 'bg-[#FEF6E6] border-[#F59E0B] text-[#92400E]'
                                : 'bg-[#FAF7F0] border-[#E5DEC9] text-[#6E5C49] hover:border-[#B68F63]'
                            }`}
                          >
                            {mins} دقائق
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Puzzle Categories & Progress Preview */}
              {gameMode === 'puzzle' && (
                <div className="pt-1 space-y-2.5">
                  <div className="flex items-center justify-between text-xs font-bold text-[#6E5C49]">
                    <span>اختر فئة التحدي</span>
                    <span className="tabular-nums">
                      التقدم الكلي: {solvedPuzzleIds.length} / {BEGINNER_PUZZLES.length}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {PUZZLE_CATEGORIES.map((cat) => {
                      const catPuzzles = getPuzzlesByCategory(cat.id);
                      const solvedCount = catPuzzles.filter((p) =>
                        solvedPuzzleIds.includes(p.id)
                      ).length;
                      const pct = Math.round((solvedCount / catPuzzles.length) * 100);
                      const isSelected = selectedCategory === cat.id;
                      const isCompleted = solvedCount === catPuzzles.length;

                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.id);
                            soundFx.playSelect();
                          }}
                          className={`w-full text-right p-3 rounded-xl border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#FEF8EC] border-[#F59E0B] shadow-sm'
                              : 'bg-[#FAF7F0] border-[#DFD5C0] hover:border-[#B68F63]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-2 text-sm font-bold text-[#2B2620]">
                              {cat.id === 'checkmate_tactics' ? (
                                <Swords className="w-4 h-4 text-[#E15B64]" />
                              ) : cat.id === 'king_protection' ? (
                                <Shield className="w-4 h-4 text-[#10B981]" />
                              ) : (
                                <Sparkles className="w-4 h-4 text-[#5B4FE9]" />
                              )}
                              <span>{cat.title}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[#6E5C49]">
                              {isCompleted && (
                                <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
                              )}
                              <span>
                                {solvedCount} / {catPuzzles.length}
                              </span>
                            </span>
                          </div>

                          <div className="w-full h-2 rounded-full bg-[#EAE2CF] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${pct}%`,
                                backgroundColor: cat.accentColor,
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Free Sandbox Training Preview */}
              {gameMode === 'sandbox' && (
                <div className="pt-1">
                  <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-1">
                    <p className="text-xs font-bold text-[#059669]">
                      لعب حر بدون قيود القواعد
                    </p>
                    <p className="text-xs sm:text-sm text-[#065F46] leading-relaxed">
                      اسحب وأفلت أي قطعة في أي مربع على الرقعة لاستكشاف حركاتها مع أسهم المسار والأصوات!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Achievement Badges Showcase on Main Menu */}
            <div className="bg-[#FFFDF7]/92 border border-[#DFD5C0] rounded-2xl p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Trophy className="w-4 h-4 text-[#D97706] shrink-0" />
                  <span className="text-sm font-bold text-[#2B2620] truncate">
                    أوسمة الإنجاز
                  </span>
                  <span className="text-xs font-bold text-[#6E5C49] tabular-nums whitespace-nowrap">
                    · {unlockedBadgesCount} / {achievements.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFocusedAchievementId(null);
                    setIsAchievementsOpen(true);
                    soundFx.playSelect();
                  }}
                  className="text-xs font-bold text-[#5B4FE9] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  عرض كل المهام
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {achievements.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={() => {
                      setFocusedAchievementId(badge.id);
                      setIsAchievementsOpen(true);
                      soundFx.playSelect();
                    }}
                    title={`${badge.title}: ${badge.description}`}
                    className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border transition-all cursor-pointer text-center ${
                      badge.unlocked
                        ? 'bg-[#FEF8EC] border-[#F3D19E] hover:border-[#D97706]'
                        : 'bg-[#FAF7F0] border-[#E5DEC9] opacity-80 hover:opacity-100 hover:border-[#B68F63]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                        badge.unlocked ? 'bg-[#FFFDF7]' : 'bg-[#EFE9DA]'
                      }`}
                    >
                      <AchievementBadgeIcon
                        kind={badge.icon}
                        unlocked={badge.unlocked}
                        accentColor={badge.accentColor}
                        sizeClass="w-5 h-5"
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#2B2620] leading-tight line-clamp-1 w-full">
                      {badge.title}
                    </span>
                    <span
                      className={`text-[10px] font-bold tabular-nums ${
                        badge.unlocked ? 'text-[#059669]' : 'text-[#7D7060]'
                      }`}
                    >
                      {badge.unlocked ? 'مفتوح' : `${badge.current}/${badge.target}`}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Primary Start CTA */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={startNewGame}
                className="inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-[#E15B64] hover:bg-[#CC4952] text-white font-display text-xl font-bold shadow-[0_8px_20px_rgba(225,91,100,0.28)] transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-6 h-6 fill-current" />
                <span>ابدأ اللعب الآن</span>
              </button>
            </div>
          </div>
        </main>

        {/* Single flat control-hint line */}
        <footer className="relative z-10 px-6 pb-5">
          <p className="text-xs sm:text-sm text-[#6E5C49] font-medium">
            اختر القطعة ثم اضغط على المربع المتاح · اضغط Enter للبدء · استخدم التلميح الذكي في أي وقت
          </p>
        </footer>

        <PieceGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
        <AchievementsModal
          isOpen={isAchievementsOpen}
          onClose={() => setIsAchievementsOpen(false)}
          achievements={achievements}
          stats={playerStats}
          focusedId={focusedAchievementId}
        />
      </div>
    );
  }

  // ==========================================
  // PLAYING / PAUSED / GAME OVER SHELL
  // ==========================================
  const whiteLabel =
    gameMode === 'sandbox'
      ? 'القطع البيضاء (سحب حر)'
      : gameMode === 'puzzle'
      ? 'تحدي البطل (الأبيض)'
      : gameMode === 'ai'
      ? 'أنت (الأبيض)'
      : 'اللاعب ١ (الأبيض)';
  const blackLabel =
    gameMode === 'sandbox'
      ? 'القطع السوداء (سحب حر)'
      : gameMode === 'puzzle'
      ? 'وضعية التحدي (الأسود)'
      : gameMode === 'ai'
      ? `الكمبيوتر (${difficulty === 'easy' ? 'مبسط' : difficulty === 'medium' ? 'متوسط' : 'تحدي'})`
      : 'اللاعب ٢ (الأسود)';

  return (
    <div className="min-h-[100dvh] w-full bg-[#FAF7F0] text-[#2B2620] flex flex-col">
      {/* Slim Game HUD Utility Strip */}
      <header className="w-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 border-b border-[#E5DEC9] bg-[#FFFDF7]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 shrink-0">
            <ChessPieceSvg type="n" color="w" />
          </div>
          <span className="font-display text-base sm:text-lg font-bold text-[#2B2620] truncate">
            {gameMode === 'sandbox'
              ? 'رقعة التدريب الحر'
              : gameMode === 'puzzle'
              ? 'تحدي المبتدئين · لغز اليوم'
              : 'شطرنج اليونيكورن'}
          </span>
          <span className="hidden sm:inline text-xs text-[#6E5C49] font-medium whitespace-nowrap tabular-nums">
            {gameMode === 'sandbox'
              ? '· اسحب وأفلت بحرية'
              : gameMode === 'puzzle'
              ? `· اللغز ${puzzleIndex + 1} من ${BEGINNER_PUZZLES.length}`
              : `· النقلة ${gameState.fullMoveNumber}`}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsGuideOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-xs sm:text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4 text-[#5B4FE9]" />
            <span className="hidden sm:inline">دليل القطع</span>
          </button>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="p-2 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-[#2B2620] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 sm:w-5 sm:h-5" /> : <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>

          <button
            type="button"
            onClick={() => setScreen('PAUSED')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-xs sm:text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pause className="w-4 h-4" />
            <span className="hidden sm:inline">إيقاف</span>
          </button>
        </div>
      </header>

      {/* Main Playfield + Side Teaching Panel */}
      <main className="flex-1 w-full max-w-[1260px] mx-auto px-3 sm:px-6 py-3 sm:py-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-4 lg:gap-7 items-center">
        {/* Chessboard Stage (Primary Focal Anchor) */}
        <section className="flex flex-col items-center justify-center w-full gap-2.5">
          {/* Top Opponent Bar (or White if flipped) */}
          <PlayerStrip
            color={flipped ? 'w' : 'b'}
            label={flipped ? whiteLabel : blackLabel}
            isActive={gameMode !== 'sandbox' && gameState.turn === (flipped ? 'w' : 'b') && !isGameEnded}
            isThinking={isAITurn && !flipped}
            captured={flipped ? gameState.capturedByWhite : gameState.capturedByBlack}
            lead={gameMode === 'sandbox' ? 0 : flipped ? whiteLead : blackLead}
            stars={
              gameMode === 'sandbox'
                ? null
                : gameMode === 'puzzle'
                ? flipped
                  ? totalPuzzleStars
                  : null
                : gameMode === 'ai' && !flipped
                ? null
                : flipped
                ? playerStars.w
                : playerStars.b
            }
            timerSeconds={isTimeChallengeActive && flipped ? remainingSeconds : null}
            lowTimeActive={isLowTime && flipped}
          />

          <ChessBoard
            gameState={gameState}
            selectedSquare={selectedSquare}
            legalMovesForSelected={legalMovesForSelected}
            flipped={flipped}
            isInteractive={
              screen === 'PLAYING' &&
              !isAITurn &&
              !isGameEnded &&
              (gameMode !== 'puzzle' || puzzleStatus === 'solving')
            }
            showSafetyWarnings={showSafetyWarnings && gameMode !== 'sandbox'}
            activeHint={activeHint}
            lastEffect={lastEffect}
            freePlayMode={gameMode === 'sandbox'}
            sandboxArrows={sandboxArrows}
            lowTimeActive={isLowTime}
            onSquareClick={handleSquareClick}
            onPieceDrop={handleSandboxMove}
            onPaletteDrop={handleSandboxPlacePiece}
          />

          {/* Bottom Player Bar */}
          <PlayerStrip
            color={flipped ? 'b' : 'w'}
            label={flipped ? blackLabel : whiteLabel}
            isActive={gameMode !== 'sandbox' && gameState.turn === (flipped ? 'b' : 'w') && !isGameEnded}
            isThinking={isAITurn && flipped}
            captured={flipped ? gameState.capturedByBlack : gameState.capturedByWhite}
            lead={gameMode === 'sandbox' ? 0 : flipped ? blackLead : whiteLead}
            stars={
              gameMode === 'sandbox'
                ? null
                : gameMode === 'puzzle'
                ? flipped
                  ? null
                  : totalPuzzleStars
                : gameMode === 'ai' && flipped
                ? null
                : flipped
                ? playerStars.b
                : playerStars.w
            }
            timerSeconds={isTimeChallengeActive && !flipped ? remainingSeconds : null}
            lowTimeActive={isLowTime && !flipped}
          />
        </section>

        {/* Side Educational & Controls Panel */}
        <aside className="w-full flex flex-col gap-3.5 bg-[#FFFDF7] border border-[#DFD5C0] rounded-2xl p-4 sm:p-5 shadow-sm">
          {gameMode === 'sandbox' ? (
            <>
              {/* Sandbox Intro & Coach */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#059669]">
                  <span className="inline-flex items-center gap-1.5">
                    <Compass className="w-4 h-4" />
                    <span>رقعة التدريب الحر</span>
                  </span>
                  <span>بدون قيود</span>
                </div>
                <p className="text-sm font-medium text-[#2B2620] leading-relaxed min-h-[40px]">
                  {coachMessage}
                </p>
              </div>

              <hr className="border-[#ECE5D3]" />

              {/* Piece Palette to Drag or Click-Place */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#6E5C49]">
                  صندوق القطع (اسحب للرقعة أو اضغط للاختيار)
                </p>

                {(['w', 'b'] as Color[]).map((pColor) => (
                  <div key={pColor} className="grid grid-cols-6 gap-1.5">
                    {(['n', 'q', 'r', 'b', 'k', 'p'] as PieceType[]).map((pType) => {
                      const isBrushActive =
                        !sandboxEraser &&
                        sandboxBrush?.type === pType &&
                        sandboxBrush?.color === pColor;
                      return (
                        <button
                          key={`${pColor}-${pType}`}
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            e.dataTransfer.setData(
                              'application/json',
                              JSON.stringify({ kind: 'tray', type: pType, color: pColor })
                            );
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          onClick={() => {
                            setSandboxEraser(false);
                            setSandboxBrush((prev) =>
                              prev?.type === pType && prev?.color === pColor
                                ? null
                                : { type: pType, color: pColor }
                            );
                            soundFx.playSelect();
                          }}
                          title={`${PIECE_NAMES_AR[pType]} (${pColor === 'w' ? 'أبيض' : 'أسود'})`}
                          className={`aspect-square p-1 rounded-xl border-2 transition-all cursor-grab active:cursor-grabbing flex items-center justify-center ${
                            isBrushActive
                              ? 'border-[#5B4FE9] bg-[#F3F1FD]'
                              : 'border-[#E5DEC9] bg-[#FAF7F0] hover:border-[#B68F63]'
                          }`}
                        >
                          <ChessPieceSvg type={pType} color={pColor} />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>

              <hr className="border-[#ECE5D3]" />

              {/* Arrow Controls */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPatternArrows((prev) => !prev)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    showPatternArrows
                      ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#5E5448]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <MoveIcon className="w-4 h-4 shrink-0" />
                    <span>أسهم مسار حركة القطعة</span>
                  </span>
                  <span>{showPatternArrows ? 'ظاهرة' : 'مخفية'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSandboxEraser((prev) => !prev);
                    setSandboxBrush(null);
                    soundFx.playSelect();
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                    sandboxEraser
                      ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                      : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#5E5448]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Eraser className="w-4 h-4 shrink-0" />
                    <span>ممحاة القطع (اضغط لحذف قطعة)</span>
                  </span>
                  <span>{sandboxEraser ? 'نشطة' : 'متوقفة'}</span>
                </button>
              </div>

              {/* Board Reset / Clear Actions */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleClearSandboxBoard}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#E15B64] hover:text-[#E15B64] text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>إفراغ الرقعة</span>
                </button>

                <button
                  type="button"
                  onClick={startNewGame}
                  className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>الترتيب الكامل</span>
                </button>
              </div>
            </>
          ) : gameMode === 'puzzle' ? (
            (() => {
              const activeCategoryMeta =
                PUZZLE_CATEGORIES.find((c) => c.id === currentPuzzle.category) ||
                PUZZLE_CATEGORIES[0];
              const categoryPuzzles = getPuzzlesByCategory(currentPuzzle.category);
              const catSolvedCount = categoryPuzzles.filter((p) =>
                solvedPuzzleIds.includes(p.id)
              ).length;
              const isCatCompleted = catSolvedCount === categoryPuzzles.length;
              const currentInCatIdx = categoryPuzzles.findIndex(
                (p) => p.id === currentPuzzle.id
              );
              const nextInCat =
                categoryPuzzles[(currentInCatIdx + 1) % categoryPuzzles.length];
              const nextGlobalIdx = BEGINNER_PUZZLES.findIndex(
                (p) => p.id === nextInCat.id
              );

              return (
                <>
                  {/* Category Switcher Tabs */}
                  <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F3EEE1] border border-[#E5DEC9]">
                    {PUZZLE_CATEGORIES.map((cat) => {
                      const catItems = getPuzzlesByCategory(cat.id);
                      const doneCount = catItems.filter((p) =>
                        solvedPuzzleIds.includes(p.id)
                      ).length;
                      const active = cat.id === currentPuzzle.category;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => startCategoryPuzzle(cat.id)}
                          className={`px-2 py-2 rounded-lg text-[11px] font-bold transition-colors cursor-pointer text-center ${
                            active
                              ? 'bg-[#FFFDF7] text-[#2B2620] shadow-sm'
                              : 'text-[#6E5C49] hover:text-[#2B2620]'
                          }`}
                        >
                          <div className="truncate">
                            {cat.id === 'checkmate_tactics'
                              ? 'كش ملك'
                              : cat.id === 'king_protection'
                              ? 'حماية الملك'
                              : 'اليونيكورن'}
                          </div>
                          <div className="text-[10px] opacity-80 tabular-nums">
                            {doneCount}/{catItems.length}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Progress Tracker */}
                  <div className="p-3 rounded-xl bg-[#FEF8EC] border border-[#F3D8A0] space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-[#92400E]">
                      <span>{activeCategoryMeta.title}</span>
                      <span className="tabular-nums">
                        {catSolvedCount} / {categoryPuzzles.length} مكتمل
                      </span>
                    </div>

                    {/* Stepper dots for each puzzle in category */}
                    <div className="grid grid-cols-4 gap-2">
                      {categoryPuzzles.map((p, idx) => {
                        const isDone = solvedPuzzleIds.includes(p.id);
                        const isCurrent = p.id === currentPuzzle.id;
                        const globalIdx = BEGINNER_PUZZLES.findIndex(
                          (item) => item.id === p.id
                        );
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => startPuzzleAt(globalIdx)}
                            title={p.title}
                            className={`h-9 rounded-lg border-2 flex items-center justify-center gap-1 text-xs font-bold tabular-nums transition-all cursor-pointer ${
                              isCurrent
                                ? 'border-[#5B4FE9] bg-[#F3F1FD] text-[#4338CA]'
                                : isDone
                                ? 'border-[#10B981] bg-[#ECFDF5] text-[#059669]'
                                : 'border-[#DFD5C0] bg-[#FFFDF7] text-[#6E5C49] hover:border-[#B68F63]'
                            }`}
                          >
                            {isDone ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : (
                              <span>{idx + 1}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {isCatCompleted && (
                      <p className="text-[11px] font-bold text-[#059669] flex items-center gap-1 pt-0.5">
                        <Crown className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        <span>أتممت جميع ألغاز هذه الفئة! بطل رائع!</span>
                      </p>
                    )}
                  </div>

                  {/* Puzzle Header & Goal */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-[#B45309]">
                      <span>{currentPuzzle.subtitle}</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706]" />
                        +{currentPuzzle.rewardStars} نجوم
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#2B2620]">
                      {currentPuzzle.title}
                    </h2>
                    <p className="text-sm font-medium text-[#3E372F] leading-relaxed">
                      {coachMessage}
                    </p>
                  </div>

                  {/* Puzzle Action Area: Solved vs Solving */}
                  {puzzleStatus === 'solved' ? (
                    <div className="p-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] space-y-3 text-center">
                      <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#D1FAE5] text-[#059669]">
                        <Trophy className="w-5 h-5" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-display text-base font-bold text-[#065F46]">
                          {isCatCompleted
                            ? `مبروك! أنهيت فئة ${activeCategoryMeta.title}!`
                            : 'ممتاز! حللت اللغز بنجاح!'}
                        </p>
                        <p className="text-xs text-[#047857] tabular-nums">
                          ربحت +{currentPuzzle.rewardStars} نجوم · التقدم الكلي: {solvedPuzzleIds.length}/{BEGINNER_PUZZLES.length}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => startPuzzleAt(nextGlobalIdx >= 0 ? nextGlobalIdx : puzzleIndex + 1)}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white font-display text-base font-bold transition-colors cursor-pointer"
                      >
                        <span>اللغز التالي في الفئة</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={handleRequestHint}
                        disabled={puzzleStatus !== 'solving'}
                        className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#5B4FE9] hover:bg-[#4B3FD6] disabled:opacity-50 text-white font-display text-base font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        <Lightbulb className="w-5 h-5" />
                        <span>مساعدة: تلميح ذكي</span>
                      </button>

                      {activeHint && (
                        <div className="p-3 rounded-xl bg-[#F3F1FD] border border-[#C9C3F7] space-y-1">
                          <div className="flex items-center gap-1.5 text-sm font-bold text-[#4338CA]">
                            <Sparkles className="w-4 h-4 shrink-0" />
                            <span>{activeHint.title}</span>
                          </div>
                          <p className="text-xs sm:text-sm text-[#2B2620] leading-relaxed">
                            {activeHint.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Puzzle Navigation */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => startPuzzleAt(puzzleIndex)}
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>إعادة اللغز</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        startPuzzleAt(nextGlobalIdx >= 0 ? nextGlobalIdx : puzzleIndex + 1)
                      }
                      className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>لغز آخر</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                </>
              );
            })()
          ) : (
            <>
              {/* Time Challenge Countdown Card (AI Mode) */}
              {isTimeChallengeActive && (
                <div
                  className={`relative overflow-hidden rounded-xl border-2 p-3.5 transition-colors space-y-2 ${
                    isLowTime
                      ? 'bg-gradient-to-br from-[#FFF4D6] via-[#FFE8D6] to-[#FDE2E4] border-[#F59E0B] shadow-sm'
                      : 'bg-[#F8F5EE] border-[#E5DEC9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                      <Hourglass
                        className={`w-4 h-4 text-[#D97706] ${
                          isLowTime ? 'animate-timer-star-dance' : ''
                        }`}
                      />
                      <span>
                        {timeChallengeMode === 'per_move'
                          ? 'تحدي الوقت · لكل حركة'
                          : 'تحدي الوقت · للمباراة'}
                      </span>
                    </div>

                    <div
                      className={`inline-flex items-center gap-1.5 font-display text-lg font-extrabold tabular-nums ${
                        isLowTime
                          ? 'text-[#C81E1E] animate-timer-cheer-pulse'
                          : 'text-[#2B2620]'
                      }`}
                      dir="ltr"
                    >
                      {isLowTime && (
                        <Sparkles className="w-4 h-4 text-[#F59E0B] animate-timer-star-dance" />
                      )}
                      <span>{formatCountdown(remainingSeconds)}</span>
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div className="w-full h-2.5 rounded-full bg-[#E6DEC8] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isLowTime
                          ? 'bg-gradient-to-r from-[#F59E0B] via-[#EC4899] to-[#E15B64]'
                          : 'bg-[#5B4FE9]'
                      }`}
                      style={{ width: `${timerPercent}%` }}
                    />
                  </div>

                  {isLowTime ? (
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#92400E]">
                      <span className="inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706] animate-timer-star-dance" />
                        <span>هيا يا بطل! أسرع بنقلة ذكية قبل انتهاء الوقت!</span>
                      </span>
                    </div>
                  ) : (
                    <p className="text-[11px] font-medium text-[#6E5C49]">
                      {isAITurn
                        ? 'المؤقت متوقف ريثما يفكر الكمبيوتر...'
                        : timeChallengeMode === 'per_move'
                        ? 'يتجدد المؤقت مع كل حركة جديدة تقوم بها.'
                        : 'يعمل المؤقت فقط خلال دورك للتفكير.'}
                    </p>
                  )}
                </div>
              )}

              {/* Coach Feedback Message */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#6E5C49]">
                  <span>المعلم الصغير</span>
                  <span className="tabular-nums">
                    {gameState.status === 'check' ? 'حالة كش ملك!' : `النقلة ${gameState.fullMoveNumber}`}
                  </span>
                </div>
                <p className="text-sm sm:text-base font-medium text-[#2B2620] leading-relaxed min-h-[44px]">
                  {coachMessage}
                </p>
              </div>

              <hr className="border-[#ECE5D3]" />

              {/* Smart Educational Hint CTA + Card */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleRequestHint}
                  disabled={isAITurn || isGameEnded}
                  className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3.5 rounded-xl bg-[#5B4FE9] hover:bg-[#4B3FD6] disabled:opacity-50 disabled:cursor-not-allowed text-white font-display text-base font-bold shadow-sm transition-colors cursor-pointer"
                >
                  <Lightbulb className="w-5 h-5" />
                  <span>مساعدة: تلميح ذكي</span>
                </button>

                {activeHint && (
                  <div className="p-3.5 rounded-xl bg-[#F3F1FD] border border-[#C9C3F7] space-y-1">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-[#4338CA]">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>{activeHint.title}</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#2B2620] leading-relaxed">
                      {activeHint.explanation}
                    </p>
                  </div>
                )}
              </div>

              {/* Rewards & Stars Card */}
              <div className="p-3.5 rounded-xl bg-[#FEF8EC] border border-[#F3D8A0] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#92400E]">
                    <Award className="w-4 h-4 text-[#D97706]" />
                    <span>مكافآت النقلات الذكية</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706]" />
                    {gameMode === 'ai'
                      ? `${playerStars.w} · ${getRewardMilestoneTitle(playerStars.w)}`
                      : `أبيض ${playerStars.w} · أسود ${playerStars.b}`}
                  </span>
                </div>
                {lastReward ? (
                  <p className="text-xs text-[#78350F] leading-relaxed">
                    <strong>+{lastReward.stars} نجوم ({lastReward.badgeTitle}):</strong>{' '}
                    {lastReward.reason}
                  </p>
                ) : (
                  <p className="text-xs text-[#92400E]/80 leading-relaxed">
                    احصل على نجوم إضافية عند أكل القطع بأمان، التبييت، إنقاذ قطعة مهددة، أو قفزات اليونيكورن!
                  </p>
                )}
              </div>

              <hr className="border-[#ECE5D3]" />

              {/* Helper Controls */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={undoStack.length === 0 || isAITurn}
                  className="inline-flex items-center justify-center gap-2 px-3 py-3 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] disabled:opacity-45 disabled:cursor-not-allowed text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Undo2 className="w-4 h-4" />
                  <span>تراجع</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFlipped((f) => !f);
                    soundFx.playSelect();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-3 py-3 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-sm font-bold text-[#2B2620] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>اقلب الرقعة</span>
                </button>
              </div>

              {/* Beginner Safety Warning Toggle */}
              <button
                type="button"
                onClick={() => setShowSafetyWarnings((prev) => !prev)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  showSafetyWarnings
                    ? 'bg-[#FEF6E6] border-[#F3D19E] text-[#92400E]'
                    : 'bg-[#FAF7F0] border-[#DFD5C0] text-[#5E5448]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>تنبيه المربعات الخطرة</span>
                </span>
                <span>{showSafetyWarnings ? 'مفعّل' : 'متوقف'}</span>
              </button>

              {/* Compact Move History */}
              <div className="pt-1">
                <p className="text-xs font-bold text-[#6E5C49] mb-1.5">آخر النقلات</p>
                {gameState.history.length === 0 ? (
                  <p className="text-xs text-[#8C7D6B]">لم تبدأ النقلات بعد — اختر قطعة بيضاء للبدء.</p>
                ) : (
                  <div
                    dir="ltr"
                    className="flex flex-wrap gap-x-2.5 gap-y-1 max-h-20 overflow-y-auto text-xs font-mono tabular-nums text-[#4A4238] bg-[#FAF7F0] border border-[#E5DEC9] rounded-xl p-2.5"
                  >
                    {gameState.history.slice(-10).map((rec, idx, arr) => {
                      const globalIdx = gameState.history.length - arr.length + idx;
                      const moveNum = Math.floor(globalIdx / 2) + 1;
                      const isWhite = globalIdx % 2 === 0;
                      return (
                        <span key={globalIdx} className="whitespace-nowrap">
                          {isWhite ? `${moveNum}. ` : ''}
                          <strong className="font-semibold">{rec.notation}</strong>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </main>

      {/* Pawn Promotion Choice Modal */}
      {pendingPromotion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2620]/55"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFDF7] border-2 border-[#D8B994] rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">
              ترقية البيدق! اختر قطعة جديدة
            </h2>
            <p className="text-sm text-[#5E5448]">
              وصل بيدقك إلى نهاية الرقعة! اختر القطعة التي سيتحول إليها:
            </p>
            <div className="grid grid-cols-4 gap-3 pt-1">
              {(['q', 'n', 'r', 'b'] as PieceType[]).map((promoType) => {
                const moveOpt = pendingPromotion.find((m) => m.promotion === promoType);
                if (!moveOpt) return null;
                return (
                  <button
                    key={promoType}
                    type="button"
                    onClick={() => executeMove(moveOpt, gameState)}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#FAF7F0] border-2 border-[#DFD5C0] hover:border-[#5B4FE9] hover:bg-[#F3F1FD] transition-all cursor-pointer"
                  >
                    <div className="w-12 h-12">
                      <ChessPieceSvg type={promoType} color={moveOpt.piece.color} />
                    </div>
                    <span className="text-xs font-bold text-[#2B2620]">
                      {PIECE_NAMES_AR[promoType]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {screen === 'PAUSED' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2620]/55"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FFFDF7] border-2 border-[#D8B994] rounded-2xl p-6 shadow-2xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto">
              <ChessPieceSvg type="n" color="w" />
            </div>
            <h2 className="font-display text-2xl font-bold text-[#2B2620]">استراحة قصيرة</h2>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setScreen('PLAYING')}
                className="w-full py-3.5 px-4 rounded-xl bg-[#E15B64] hover:bg-[#CC4952] text-white font-display text-lg font-bold transition-colors cursor-pointer"
              >
                متابعة اللعب
              </button>
              <button
                type="button"
                onClick={startNewGame}
                className="w-full py-3 px-4 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-[#2B2620] font-bold transition-colors cursor-pointer"
              >
                إعادة المباراة من البداية
              </button>
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="w-full py-3 px-4 rounded-xl bg-transparent hover:bg-[#F3EEE1] text-[#5E5448] font-bold transition-colors cursor-pointer"
              >
                العودة للقائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over / Victory Modal */}
      {screen === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2620]/60"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-[#FFFDF7] border-2 border-[#D8B994] rounded-2xl p-7 shadow-2xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FEF6E6] border border-[#F3D19E] flex items-center justify-center text-[#F59E0B]">
              {timeExpired ? <Hourglass className="w-9 h-9" /> : <Trophy className="w-9 h-9" />}
            </div>

            <div className="space-y-1.5">
              <h2 className="font-display text-3xl font-extrabold text-[#2B2620]">
                {timeExpired
                  ? 'انتهى الوقت!'
                  : gameState.status === 'checkmate'
                  ? gameState.winner === 'w'
                    ? 'فاز الأبيض!'
                    : 'فاز الأسود!'
                  : 'تعادل عادل!'}
              </h2>
              <p className="text-sm sm:text-base text-[#4A4238] leading-relaxed">
                {coachMessage}
              </p>
              <p className="text-xs font-bold text-[#6E5C49] tabular-nums pt-1">
                عدد النقلات: {gameState.fullMoveNumber}
                {' · '}
                {gameMode === 'ai'
                  ? `النجوم المكتسبة: ${playerStars.w} (${getRewardMilestoneTitle(playerStars.w)})`
                  : `نجوم الأبيض: ${playerStars.w} · نجوم الأسود: ${playerStars.b}`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={startNewGame}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-[#E15B64] hover:bg-[#CC4952] text-white font-display text-lg font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-5 h-5" />
                <span>العب مرة أخرى</span>
              </button>
              <button
                type="button"
                onClick={() => setScreen('TITLE_MENU')}
                className="py-3.5 px-5 rounded-xl bg-[#FAF7F0] border border-[#DFD5C0] hover:border-[#B68F63] text-[#2B2620] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                القائمة الرئيسية
              </button>
            </div>
          </div>
        </div>
      )}

      <PieceGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />
      <AchievementsModal
        isOpen={isAchievementsOpen}
        onClose={() => setIsAchievementsOpen(false)}
        achievements={achievements}
        stats={playerStats}
        focusedId={focusedAchievementId}
      />

      {/* Newly Unlocked Achievement Celebration Banner */}
      {recentUnlockedBadge && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,380px)] bg-[#FFFDF7] border-2 border-[#F59E0B] rounded-2xl p-3.5 shadow-xl flex items-center gap-3 animate-piece-land">
          <div className="w-11 h-11 rounded-xl bg-[#FEF6E6] border border-[#F3D19E] flex items-center justify-center shrink-0">
            <AchievementBadgeIcon
              kind={recentUnlockedBadge.icon}
              unlocked={true}
              accentColor={recentUnlockedBadge.accentColor}
              sizeClass="w-6 h-6"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold text-[#B45309]">
              وسام إنجاز جديد مفتوح!
            </p>
            <p className="font-display text-sm font-bold text-[#2B2620] truncate">
              {recentUnlockedBadge.title}
            </p>
            <p className="text-xs text-[#5E5448] truncate">
              {recentUnlockedBadge.description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setFocusedAchievementId(recentUnlockedBadge.id);
              setRecentUnlockedBadge(null);
              setIsAchievementsOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[#FEF6E6] hover:bg-[#FDE68A] text-xs font-bold text-[#92400E] transition-colors cursor-pointer shrink-0"
          >
            عرض
          </button>
        </div>
      )}
    </div>
  );
}

interface PlayerStripProps {
  color: Color;
  label: string;
  isActive: boolean;
  isThinking: boolean;
  captured: Piece[];
  lead: number;
  stars: number | null;
  timerSeconds?: number | null;
  lowTimeActive?: boolean;
}

const PlayerStrip: React.FC<PlayerStripProps> = ({
  color,
  label,
  isActive,
  isThinking,
  captured,
  lead,
  stars,
  timerSeconds = null,
  lowTimeActive = false,
}) => {
  return (
    <div
      className={`w-full max-w-[min(86vw,620px)] lg:max-w-[min(66vh,620px)] xl:max-w-[min(74vh,640px)] flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl border transition-colors ${
        lowTimeActive
          ? 'bg-[#FFF7E6] border-[#F59E0B] shadow-sm'
          : isActive
          ? 'bg-[#FFFDF7] border-[#5B4FE9] shadow-sm'
          : 'bg-[#F4EFE3] border-[#E2D9C5] text-[#5E5448]'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 shrink-0">
          <ChessPieceSvg type="k" color={color} />
        </div>
        <span className="font-display text-sm sm:text-base font-bold truncate">{label}</span>
        {isActive && (
          <span className="text-xs font-bold text-[#5B4FE9] whitespace-nowrap">
            · {isThinking ? 'يفكر...' : 'دورك الآن'}
          </span>
        )}
      </div>

      {/* Timer, Stars, Captured Pieces & Material Advantage */}
      <div className="flex items-center gap-2.5 shrink-0">
        {timerSeconds !== null && (
          <span
            className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold tabular-nums ${
              lowTimeActive
                ? 'text-[#C81E1E] animate-timer-cheer-pulse'
                : 'text-[#4338CA]'
            }`}
            dir="ltr"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{formatCountdown(timerSeconds)}</span>
          </span>
        )}
        {stars !== null && (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] tabular-nums">
            <Star className="w-3.5 h-3.5 fill-[#F59E0B] text-[#D97706]" />
            {stars}
          </span>
        )}
        <div className="flex items-center -space-x-1 space-x-reverse">
          {captured.slice(-8).map((p, idx) => (
            <div key={idx} className="w-5 h-5">
              <ChessPieceSvg type={p.type} color={p.color} />
            </div>
          ))}
        </div>
        {lead > 0 && (
          <span className="text-xs font-bold text-[#059669] tabular-nums pr-1" dir="ltr">
            +{lead}
          </span>
        )}
      </div>
    </div>
  );
};

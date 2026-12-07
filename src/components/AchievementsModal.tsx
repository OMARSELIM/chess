import React, { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Star,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import {
  AchievementCategory,
  AchievementIconKind,
  AchievementStatus,
  PlayerStats,
} from '../engine/achievements';
import { ChessPieceSvg } from './ChessPieces';
import { soundFx } from '../audio/soundFx';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievements: AchievementStatus[];
  stats: PlayerStats;
  focusedId?: string | null;
}

export const AchievementBadgeIcon: React.FC<{
  kind: AchievementIconKind;
  unlocked: boolean;
  accentColor: string;
  sizeClass?: string;
}> = ({ kind, unlocked, accentColor, sizeClass = 'w-6 h-6' }) => {
  if (kind === 'unicorn') {
    return (
      <div className={`${sizeClass} ${unlocked ? '' : 'grayscale opacity-60'}`}>
        <ChessPieceSvg type="n" color="w" />
      </div>
    );
  }

  const colorStyle = unlocked ? { color: accentColor } : undefined;
  const mutedClass = unlocked ? '' : 'text-[#9B8E7E]';

  switch (kind) {
    case 'trophy':
      return <Trophy className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'flame':
      return <Flame className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'shield':
      return <Shield className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'swords':
      return <Swords className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'crown':
      return <Crown className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'sparkles':
      return <Sparkles className={`${sizeClass} ${mutedClass}`} style={colorStyle} />;
    case 'star':
    default:
      return (
        <Star
          className={`${sizeClass} ${mutedClass} ${unlocked ? 'fill-current' : ''}`}
          style={colorStyle}
        />
      );
  }
};

type FilterTab = 'all' | AchievementCategory;

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: 'all', label: 'كل الأوسمة' },
  { id: 'matches', label: 'المباريات' },
  { id: 'puzzles', label: 'الألغاز' },
  { id: 'skills', label: 'المهارات' },
];

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  achievements,
  stats,
  focusedId,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all');

  useEffect(() => {
    if (isOpen && focusedId) {
      setFilter('all');
    }
  }, [isOpen, focusedId]);

  if (!isOpen) return null;

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const visible =
    filter === 'all'
      ? achievements
      : achievements.filter((a) => a.category === filter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2620]/55"
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievements-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-[#FAF7F0] border-2 border-[#D8B994] rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FFFDF7] border-b border-[#E5DEC9]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FEF6E6] border border-[#F3D19E] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-[#D97706]" />
            </div>
            <div className="min-w-0">
              <h2
                id="achievements-modal-title"
                className="font-display text-lg sm:text-xl font-bold text-[#2B2620] truncate"
              >
                أوسمة الإنجاز والأبطال
              </h2>
              <p className="text-xs text-[#6E5C49] font-medium tabular-nums">
                مفتوحة: {unlockedCount} / {achievements.length} · سلسلة الفوز الحالية:{' '}
                {stats.currentWinStreak} · إجمالي الانتصارات: {stats.totalWins}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5E5448] hover:bg-[#EFE9DA] hover:text-[#2B2620] transition-colors cursor-pointer shrink-0"
            aria-label="إغلاق أوسمة الإنجاز"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 px-5 py-3 bg-[#F3EEE1] border-b border-[#E5DEC9] overflow-x-auto">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setFilter(tab.id);
                  soundFx.playSelect();
                }}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#5B4FE9] text-white shadow-sm'
                    : 'bg-[#FFFDF7] border border-[#DFD5C0] text-[#4A4238] hover:border-[#B68F63]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Achievements Grid */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {visible.map((badge) => {
            const isFocused = focusedId === badge.id;
            return (
              <div
                key={badge.id}
                className={`rounded-2xl border-2 p-4 transition-all flex items-start gap-3.5 ${
                  badge.unlocked
                    ? 'bg-[#FFFDF7] border-[#F3D19E] shadow-sm'
                    : 'bg-[#F5F0E4] border-[#E2D9C5]'
                } ${isFocused ? 'ring-2 ring-[#5B4FE9] ring-offset-2 ring-offset-[#FAF7F0]' : ''}`}
              >
                {/* Medal Emblems */}
                <div
                  className={`relative w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border-2 ${
                    badge.unlocked
                      ? 'bg-[#FEF8EC] border-[#F59E0B]/50'
                      : 'bg-[#EAE2CF] border-[#D5CBB7]'
                  }`}
                >
                  <AchievementBadgeIcon
                    kind={badge.icon}
                    unlocked={badge.unlocked}
                    accentColor={badge.accentColor}
                    sizeClass="w-8 h-8"
                  />
                  {!badge.unlocked && (
                    <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-[#FAF7F0] border border-[#D5CBB7] flex items-center justify-center">
                      <Lock className="w-3 h-3 text-[#7D7060]" />
                    </span>
                  )}
                  {badge.unlocked && (
                    <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-[#10B981] text-white flex items-center justify-center shadow-sm">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>

                {/* Details + Progress */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3
                      className={`font-display text-base font-bold truncate ${
                        badge.unlocked ? 'text-[#2B2620]' : 'text-[#5E5448]'
                      }`}
                    >
                      {badge.title}
                    </h3>
                    <span
                      className={`text-xs font-bold tabular-nums shrink-0 ${
                        badge.unlocked ? 'text-[#059669]' : 'text-[#7D7060]'
                      }`}
                    >
                      {badge.unlocked ? 'مفتوح' : `${badge.current} / ${badge.target}`}
                    </span>
                  </div>

                  <p className="text-xs text-[#5E5448] leading-relaxed">
                    {badge.description}
                  </p>

                  {/* Progress Bar */}
                  <div className="pt-1">
                    <div className="w-full h-2 rounded-full bg-[#E5DEC9] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${badge.percent}%`,
                          backgroundColor: badge.unlocked ? '#10B981' : badge.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

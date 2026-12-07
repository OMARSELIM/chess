import React from 'react';
import { Square } from '../engine/chessEngine';

export interface MoveEffectEvent {
  id: number;
  from: Square;
  to: Square;
  isUnicorn: boolean;
  isCapture: boolean;
  isStrongCapture?: boolean;
  isCheck: boolean;
  checkedKingSq?: Square | null;
  isCastle: boolean;
  isPromotion: boolean;
  hasReward?: boolean;
  calloutText?: string;
}

interface MoveEffectsLayerProps {
  effect: MoveEffectEvent | null;
  flipped: boolean;
}

const SPARKLE_VECTORS = [
  { tx: '-36px', ty: '-38px', color: '#F59E0B', size: 14 },
  { tx: '38px', ty: '-34px', color: '#E15B64', size: 15 },
  { tx: '-42px', ty: '14px', color: '#5B4FE9', size: 13 },
  { tx: '40px', ty: '20px', color: '#10B981', size: 14 },
  { tx: '0px', ty: '-46px', color: '#FBBF24', size: 16 },
  { tx: '-22px', ty: '36px', color: '#EC4899', size: 12 },
  { tx: '24px', ty: '38px', color: '#38BDF8', size: 12 },
  { tx: '0px', ty: '42px', color: '#F59E0B', size: 13 },
];

const FLAME_PETALS = [
  { fx: '0px', fy: '-32px', rot: '0deg', size: 22, delay: 0 },
  { fx: '26px', fy: '-22px', rot: '42deg', size: 20, delay: 30 },
  { fx: '-26px', fy: '-22px', rot: '-42deg', size: 20, delay: 40 },
  { fx: '34px', fy: '4px', rot: '82deg', size: 18, delay: 55 },
  { fx: '-34px', fy: '4px', rot: '-82deg', size: 18, delay: 65 },
  { fx: '20px', fy: '24px', rot: '135deg', size: 17, delay: 75 },
  { fx: '-20px', fy: '24px', rot: '-135deg', size: 17, delay: 85 },
  { fx: '0px', fy: '28px', rot: '180deg', size: 18, delay: 95 },
];

const EMBER_SPARKS = [
  { ex: '-18px', ey: '-42px', color: '#FDE047', size: 6, delay: 20 },
  { ex: '22px', ey: '-46px', color: '#FB923C', size: 7, delay: 50 },
  { ex: '-36px', ey: '-24px', color: '#EF4444', size: 5, delay: 70 },
  { ex: '38px', ey: '-20px', color: '#FACC15', size: 6, delay: 90 },
  { ex: '6px', ey: '-54px', color: '#FDE047', size: 7, delay: 40 },
  { ex: '-12px', ey: '-36px', color: '#F97316', size: 5, delay: 110 },
];

const FieryBurstAtSquare: React.FC<{ xPct: number; yPct: number; intense?: boolean }> = ({
  xPct,
  yPct,
  intense = false,
}) => {
  return (
    <>
      {/* Radiant Fire Halo Flare */}
      <div
        className="absolute w-[15%] h-[15%] flex items-center justify-center"
        style={{
          left: `${xPct - 7.5}%`,
          top: `${yPct - 7.5}%`,
        }}
      >
        <div
          className="w-full h-full rounded-full animate-fire-flare"
          style={{
            background: intense
              ? 'radial-gradient(circle, rgba(254,240,138,0.95) 0%, rgba(251,146,60,0.8) 45%, rgba(239,68,68,0.45) 72%, rgba(239,68,68,0) 100%)'
              : 'radial-gradient(circle, rgba(254,240,138,0.85) 0%, rgba(249,115,22,0.65) 50%, rgba(239,68,68,0) 100%)',
          }}
        />
      </div>

      {/* Flame Petals & Rising Embers */}
      <div
        className="absolute"
        style={{
          left: `${xPct}%`,
          top: `${yPct}%`,
        }}
      >
        {FLAME_PETALS.map((fl, i) => (
          <svg
            key={`flame-${i}`}
            viewBox="0 0 24 32"
            className="absolute animate-flame-tongue"
            style={
              {
                width: `${fl.size}px`,
                height: `${fl.size * 1.3}px`,
                '--fx': fl.fx,
                '--fy': fl.fy,
                '--rot': fl.rot,
                animationDelay: `${fl.delay}ms`,
              } as React.CSSProperties
            }
          >
            {/* Outer crimson-orange flame */}
            <path
              d="M12 1C15 8 22 13 21 21C20.3 26.8 16.5 31 12 31C7.5 31 3.7 26.8 3 21C2 13 9 8 12 1Z"
              fill="#F97316"
            />
            {/* Inner bright sunlit core */}
            <path
              d="M12 9C14 13.5 17.5 16.5 17 21.5C16.6 25 14.5 27.5 12 27.5C9.5 27.5 7.4 25 7 21.5C6.5 16.5 10 13.5 12 9Z"
              fill="#FDE047"
            />
          </svg>
        ))}

        {EMBER_SPARKS.map((em, i) => (
          <span
            key={`ember-${i}`}
            className="absolute rounded-full animate-ember-shoot shadow-[0_0_8px_rgba(251,146,60,0.9)]"
            style={
              {
                width: `${em.size}px`,
                height: `${em.size}px`,
                backgroundColor: em.color,
                '--ex': em.ex,
                '--ey': em.ey,
                animationDelay: `${em.delay}ms`,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </>
  );
};

export const MoveEffectsLayer: React.FC<MoveEffectsLayerProps> = ({ effect, flipped }) => {
  if (!effect) return null;

  const toVisual = (sq: Square) => {
    const vr = flipped ? 7 - sq.r : sq.r;
    const vc = flipped ? 7 - sq.c : sq.c;
    return {
      xPct: (vc + 0.5) * 12.5,
      yPct: (vr + 0.5) * 12.5,
    };
  };

  const fromPos = toVisual(effect.from);
  const toPos = toVisual(effect.to);
  const checkedKingPos = effect.checkedKingSq ? toVisual(effect.checkedKingSq) : null;
  const midX = (fromPos.xPct + toPos.xPct) / 2;
  const midY = Math.min(fromPos.yPct, toPos.yPct) - 10;

  const sparkleCount =
    effect.isUnicorn || effect.isCapture || effect.isPromotion || effect.hasReward ? 8 : 4;
  const activeSparkles = SPARKLE_VECTORS.slice(0, sparkleCount);

  return (
    <div
      key={effect.id}
      className="pointer-events-none absolute inset-0 overflow-hidden z-20"
      aria-hidden="true"
    >
      {/* Rainbow Unicorn Leap Arc Trail */}
      {effect.isUnicorn && (
        <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`unicorn-trail-${effect.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.15" />
              <stop offset="45%" stopColor="#EC4899" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#5B4FE9" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <path
            d={`M ${fromPos.xPct} ${fromPos.yPct} Q ${midX} ${Math.max(2, midY)} ${toPos.xPct} ${toPos.yPct}`}
            fill="none"
            stroke={`url(#unicorn-trail-${effect.id})`}
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="3 2"
            className="opacity-80"
          />
        </svg>
      )}

      {/* Fiery Radiant Burst on Strong Capture */}
      {effect.isStrongCapture && (
        <FieryBurstAtSquare xPct={toPos.xPct} yPct={toPos.yPct} intense />
      )}

      {/* Fiery Radiant Burst on Check / Checkmate around Threatened King */}
      {effect.isCheck && checkedKingPos && (
        <FieryBurstAtSquare xPct={checkedKingPos.xPct} yPct={checkedKingPos.yPct} intense />
      )}

      {/* Additional fiery flare at attacking square if check wasn't already a strong capture */}
      {effect.isCheck && !effect.isStrongCapture && (
        <FieryBurstAtSquare xPct={toPos.xPct} yPct={toPos.yPct} />
      )}

      {/* Landing Square Ripple */}
      <div
        className="absolute w-[12.5%] h-[12.5%] flex items-center justify-center"
        style={{
          left: `${toPos.xPct - 6.25}%`,
          top: `${toPos.yPct - 6.25}%`,
        }}
      >
        <div
          className={`w-[78%] h-[78%] rounded-full border-[3px] animate-square-ripple ${
            effect.isCheck || effect.isStrongCapture
              ? 'border-[#F97316]'
              : effect.isUnicorn
              ? 'border-[#F59E0B]'
              : effect.isCapture
              ? 'border-[#E15B64]'
              : 'border-[#10B981]'
          }`}
        />
      </div>

      {/* Sparkle Burst Particles */}
      <div
        className="absolute"
        style={{
          left: `${toPos.xPct}%`,
          top: `${toPos.yPct}%`,
        }}
      >
        {activeSparkles.map((sp, i) => (
          <svg
            key={i}
            viewBox="0 0 24 24"
            className="absolute animate-sparkle-particle"
            style={
              {
                width: `${sp.size}px`,
                height: `${sp.size}px`,
                '--tx': sp.tx,
                '--ty': sp.ty,
                animationDelay: `${i * 22}ms`,
              } as React.CSSProperties
            }
          >
            <path
              d="M12 1L14.8 9.2L23 12L14.8 14.8L12 23L9.2 14.8L1 12L9.2 9.2L12 1Z"
              fill={sp.color}
            />
          </svg>
        ))}
      </div>

      {/* Encouraging Floating Callout */}
      {effect.calloutText && (
        <div
          className={`absolute animate-float-callout whitespace-nowrap px-3 py-1 rounded-lg font-display text-xs sm:text-sm font-bold shadow-md ${
            effect.isCheck || effect.isStrongCapture
              ? 'bg-gradient-to-r from-[#DC2626] via-[#EA580C] to-[#D97706] text-[#FFFDF7]'
              : 'bg-[#2B2620]/90 text-[#FFFDF7]'
          }`}
          style={{
            left: `${Math.min(84, Math.max(16, toPos.xPct))}%`,
            top: `${Math.max(10, toPos.yPct - 6)}%`,
          }}
        >
          {effect.calloutText}
        </div>
      )}
    </div>
  );
};

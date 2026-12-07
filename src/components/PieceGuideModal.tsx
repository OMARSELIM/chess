import React, { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { PieceType } from '../engine/chessEngine';
import { ChessPieceSvg, PIECE_GUIDE_DATA } from './ChessPieces';
import { soundFx } from '../audio/soundFx';

interface PieceGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PieceGuideModal: React.FC<PieceGuideModalProps> = ({ isOpen, onClose }) => {
  const [activeType, setActiveType] = useState<PieceType>('n');
  const [piecePos, setPiecePos] = useState<{ r: number; c: number }>({ r: 2, c: 2 });

  if (!isOpen) return null;

  const activeInfo = PIECE_GUIDE_DATA.find((p) => p.type === activeType) || PIECE_GUIDE_DATA[0];

  // Demo obstacles on 5x5 board when viewing Unicorn to prove it can jump!
  const blockers =
    activeType === 'n'
      ? [
          { r: 1, c: 2 },
          { r: 2, c: 1 },
          { r: 2, c: 3 },
          { r: 3, c: 2 },
        ]
      : [];

  const isBlocker = (r: number, c: number) =>
    blockers.some((b) => b.r === r && b.c === c) && !(piecePos.r === r && piecePos.c === c);

  const isLegalDemoMove = (tr: number, tc: number): boolean => {
    const dr = tr - piecePos.r;
    const dc = tc - piecePos.c;
    if (dr === 0 && dc === 0) return false;
    if (isBlocker(tr, tc)) return false;

    switch (activeType) {
      case 'n':
        return (
          (Math.abs(dr) === 2 && Math.abs(dc) === 1) ||
          (Math.abs(dr) === 1 && Math.abs(dc) === 2)
        );
      case 'k':
        return Math.abs(dr) <= 1 && Math.abs(dc) <= 1;
      case 'r':
        return dr === 0 || dc === 0;
      case 'b':
        return Math.abs(dr) === Math.abs(dc);
      case 'q':
        return dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc);
      case 'p':
        return dc === 0 && dr === -1;
    }
  };

  const handleSelectPiece = (type: PieceType) => {
    setActiveType(type);
    setPiecePos(type === 'p' ? { r: 3, c: 2 } : { r: 2, c: 2 });
    soundFx.playSelect();
  };

  const handleDemoSquareClick = (r: number, c: number) => {
    if (isLegalDemoMove(r, c)) {
      setPiecePos({ r, c });
      soundFx.playPieceMove(activeType);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2B2620]/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="piece-guide-title"
    >
      <div className="relative w-full max-w-2xl bg-[#FAF7F0] border-2 border-[#D8B994] rounded-2xl shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#FFFDF7] border-b border-[#E5DEC9]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#F59E0B]" />
            <h2 id="piece-guide-title" className="font-display text-lg sm:text-xl font-bold text-[#2B2620]">
              دليل القطع التفاعلي — جرّب التحريك بنفسك!
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-[#5E5448] hover:bg-[#EFE9DA] hover:text-[#2B2620] transition-colors cursor-pointer"
            aria-label="إغلاق الدليل"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Piece Selector Tabs */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 p-4 bg-[#F3EEE1] border-b border-[#E5DEC9]">
          {PIECE_GUIDE_DATA.map((item) => {
            const active = item.type === activeType;
            return (
              <button
                key={item.type}
                type="button"
                onClick={() => handleSelectPiece(item.type)}
                className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl border transition-all cursor-pointer min-h-[68px] ${
                  active
                    ? 'bg-[#FFFDF7] border-[#5B4FE9] shadow-sm text-[#2B2620]'
                    : 'bg-transparent border-transparent hover:bg-[#FFFDF7]/60 text-[#5E5448]'
                }`}
              >
                <div className="w-9 h-9">
                  <ChessPieceSvg type={item.type} color="w" />
                </div>
                <span className="text-xs font-bold whitespace-nowrap">
                  {item.type === 'n' ? 'اليونيكورن' : item.name.split(' ')[0]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Interactive Demo + Explanation */}
        <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          {/* Interactive 5x5 Mini Board */}
          <div className="flex flex-col items-center">
            <div
              dir="ltr"
              className="w-full max-w-[260px] aspect-square grid grid-cols-5 grid-rows-5 rounded-xl overflow-hidden border-2 border-[#B68F63] shadow-md"
            >
              {[0, 1, 2, 3, 4].map((r) =>
                [0, 1, 2, 3, 4].map((c) => {
                  const isLight = (r + c) % 2 === 0;
                  const hasActive = piecePos.r === r && piecePos.c === c;
                  const blocker = isBlocker(r, c);
                  const canMoveHere = isLegalDemoMove(r, c);

                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      onClick={() => handleDemoSquareClick(r, c)}
                      className={`relative flex items-center justify-center w-full h-full transition-colors ${
                        isLight ? 'bg-[#FFFDF7]' : 'bg-[#739E73]'
                      } ${canMoveHere ? 'cursor-pointer hover:brightness-95' : 'cursor-default'}`}
                    >
                      {hasActive && (
                        <div className="w-[82%] h-[82%] animate-piece-land">
                          <ChessPieceSvg type={activeType} color="w" />
                        </div>
                      )}
                      {blocker && (
                        <div className="w-[74%] h-[74%] opacity-80">
                          <ChessPieceSvg type="p" color="b" />
                        </div>
                      )}
                      {canMoveHere && (
                        <span className="w-[34%] h-[34%] rounded-full bg-[#5B4FE9]/80 ring-4 ring-[#5B4FE9]/25" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
            <p className="mt-2.5 text-xs text-[#6B5F52] text-center">
              اضغط على النقاط البنفسجية لتجربة حركة القطعة على الرقعة
            </p>
          </div>

          {/* Educational Text */}
          <div className="space-y-3 text-right">
            <div>
              <h3 className="font-display text-xl font-bold text-[#2B2620]">{activeInfo.name}</h3>
              <p className="text-sm font-medium text-[#5B4FE9] mt-0.5">{activeInfo.tagline}</p>
            </div>
            <p className="text-sm leading-relaxed text-[#3E372F]">{activeInfo.rule}</p>
            <div className="p-3.5 rounded-xl bg-[#FFFDF7] border border-[#E5DEC9]">
              <p className="text-xs font-bold text-[#B45309] mb-1">نصيحة البطل الصغير</p>
              <p className="text-xs leading-relaxed text-[#4A4238]">{activeInfo.tip}</p>
            </div>
            {activeType === 'p' && piecePos.r === 0 && (
              <button
                type="button"
                onClick={() => setPiecePos({ r: 3, c: 2 })}
                className="text-xs font-bold text-[#5B4FE9] underline cursor-pointer"
              >
                أعد البيدق للأسفل لتجربته مرة أخرى
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

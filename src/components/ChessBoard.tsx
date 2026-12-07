import React, { useState } from 'react';
import {
  Color,
  EducationalHint,
  FILE_LABELS_AR,
  GameState,
  isDestinationDangerous,
  isInCheck,
  Move,
  PieceType,
  SandboxArrow,
  Square,
} from '../engine/chessEngine';
import { ChessPieceSvg } from './ChessPieces';
import { MoveEffectEvent, MoveEffectsLayer } from './MoveEffectsLayer';

interface ChessBoardProps {
  gameState: GameState;
  selectedSquare: Square | null;
  legalMovesForSelected: Move[];
  flipped: boolean;
  isInteractive: boolean;
  showSafetyWarnings: boolean;
  activeHint: EducationalHint | null;
  lastEffect: MoveEffectEvent | null;
  freePlayMode?: boolean;
  sandboxArrows?: SandboxArrow[];
  lowTimeActive?: boolean;
  onSquareClick: (r: number, c: number) => void;
  onPieceDrop?: (from: Square, to: Square) => void;
  onPaletteDrop?: (type: PieceType, color: Color, to: Square) => void;
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  gameState,
  selectedSquare,
  legalMovesForSelected,
  flipped,
  isInteractive,
  showSafetyWarnings,
  activeHint,
  lastEffect,
  freePlayMode = false,
  sandboxArrows = [],
  lowTimeActive = false,
  onSquareClick,
  onPieceDrop,
  onPaletteDrop,
}) => {
  const [dragOverSq, setDragOverSq] = useState<Square | null>(null);

  const lastRecord =
    gameState.history.length > 0 ? gameState.history[gameState.history.length - 1] : null;
  const lastMove = lastRecord?.move || null;

  const whiteInCheck = !freePlayMode && isInCheck(gameState.board, 'w');
  const blackInCheck = !freePlayMode && isInCheck(gameState.board, 'b');

  const rows = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cols = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];

  const toVisualCenter = (sq: Square) => {
    const vr = flipped ? 7 - sq.r : sq.r;
    const vc = flipped ? 7 - sq.c : sq.c;
    return {
      x: (vc + 0.5) * 12.5,
      y: (vr + 0.5) * 12.5,
    };
  };

  const hintFrom = activeHint ? toVisualCenter(activeHint.move.from) : null;
  const hintTo = activeHint ? toVisualCenter(activeHint.move.to) : null;

  const isCheckSquare = (r: number, c: number) => {
    if (freePlayMode) return false;
    const p = gameState.board[r][c];
    if (!p || p.type !== 'k') return false;
    return (p.color === 'w' && whiteInCheck) || (p.color === 'b' && blackInCheck);
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, r: number, c: number) => {
    if (!freePlayMode || !isInteractive) return;
    e.dataTransfer.setData('application/json', JSON.stringify({ kind: 'board', r, c }));
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLButtonElement>, r: number, c: number) => {
    if (!freePlayMode || !isInteractive) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!dragOverSq || dragOverSq.r !== r || dragOverSq.c !== c) {
      setDragOverSq({ r, c });
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLButtonElement>, r: number, c: number) => {
    if (!freePlayMode || !isInteractive) return;
    e.preventDefault();
    setDragOverSq(null);
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const payload = JSON.parse(raw) as
        | { kind: 'board'; r: number; c: number }
        | { kind: 'tray'; type: PieceType; color: Color };
      if (payload.kind === 'board' && onPieceDrop) {
        if (payload.r !== r || payload.c !== c) {
          onPieceDrop({ r: payload.r, c: payload.c }, { r, c });
        }
      } else if (payload.kind === 'tray' && onPaletteDrop) {
        onPaletteDrop(payload.type, payload.color, { r, c });
      }
    } catch {
      // ignore invalid drop payload
    }
  };

  return (
    <div className="relative w-full max-w-[min(86vw,620px)] lg:max-w-[min(66vh,620px)] xl:max-w-[min(74vh,640px)] aspect-square select-none mx-auto">
      {/* Cheerful golden-coral halo when Time Challenge countdown is nearing zero */}
      {lowTimeActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-[22px] bg-gradient-to-tr from-[#F59E0B]/45 via-[#E15B64]/35 to-[#5B4FE9]/40 animate-timer-glow"
        />
      )}
      {/* Warm wooden outer board frame */}
      <div
        className={`relative w-full h-full p-2.5 sm:p-3.5 rounded-2xl border-2 transition-colors shadow-[0_14px_34px_rgba(74,55,40,0.16)] ${
          lowTimeActive
            ? 'bg-[#E4C28E] border-[#F59E0B]'
            : 'bg-[#D8B994] border-[#B68F63]'
        }`}
      >
        <div
          dir="ltr"
          onDragLeave={() => setDragOverSq(null)}
          className="relative w-full h-full grid grid-cols-8 grid-rows-8 rounded-xl overflow-hidden border border-[#8E6D48]"
        >
          {rows.map((r, visualRowIdx) =>
            cols.map((c, visualColIdx) => {
              const isLight = (r + c) % 2 === 0;
              const piece = gameState.board[r][c];
              const isSelected =
                selectedSquare !== null && selectedSquare.r === r && selectedSquare.c === c;
              const isLastFrom = lastMove && lastMove.from.r === r && lastMove.from.c === c;
              const isLastTo = lastMove && lastMove.to.r === r && lastMove.to.c === c;
              const legalMove = legalMovesForSelected.find(
                (m) => m.to.r === r && m.to.c === c
              );
              const isHintFrom =
                activeHint && activeHint.move.from.r === r && activeHint.move.from.c === c;
              const isHintTo =
                activeHint && activeHint.move.to.r === r && activeHint.move.to.c === c;
              const inCheckHere = isCheckSquare(r, c);
              const isDragTarget =
                dragOverSq !== null && dragOverSq.r === r && dragOverSq.c === c;

              const isDangerous =
                legalMove && showSafetyWarnings
                  ? isDestinationDangerous(gameState, legalMove)
                  : false;

              let bgClass = isLight ? 'bg-[#FFFDF7]' : 'bg-[#739E73]';
              if (isLastFrom || isLastTo) {
                bgClass = isLight ? 'bg-[#F8ECC2]' : 'bg-[#9CB46E]';
              }
              if (isSelected) {
                bgClass = 'bg-[#FCE38A]';
              }
              if (inCheckHere) {
                bgClass = 'bg-[#F4A2A8]';
              }
              if (isDragTarget) {
                bgClass = 'bg-[#C7D2FE]';
              }

              const showRankLabel = visualColIdx === 0;
              const showFileLabel = visualRowIdx === 7;
              const coordColor = isLight ? 'text-[#5A755A]' : 'text-[#FFFDF7]/90';

              const isMyTurnPiece = piece && (freePlayMode || piece.color === gameState.turn);

              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onClick={() => onSquareClick(r, c)}
                  onDragOver={(e) => handleDragOver(e, r, c)}
                  onDrop={(e) => handleDrop(e, r, c)}
                  disabled={!isInteractive && !piece}
                  aria-label={`مربع ${FILE_LABELS_AR[c]}${8 - r}`}
                  className={`relative flex items-center justify-center w-full h-full min-h-[38px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#5B4FE9] ${bgClass} ${
                    isInteractive && (freePlayMode || isMyTurnPiece || legalMove)
                      ? 'cursor-pointer'
                      : 'cursor-default'
                  }`}
                >
                  {/* Rank number (1-8) */}
                  {showRankLabel && (
                    <span
                      className={`pointer-events-none absolute top-0.5 left-1 text-[10px] sm:text-[11px] font-bold tabular-nums leading-none ${coordColor}`}
                    >
                      {8 - r}
                    </span>
                  )}

                  {/* File letter (أ-ح) */}
                  {showFileLabel && (
                    <span
                      className={`pointer-events-none absolute bottom-0.5 right-1 text-[10px] sm:text-[11px] font-bold leading-none ${coordColor}`}
                    >
                      {FILE_LABELS_AR[c]}
                    </span>
                  )}

                  {/* Hint square rings */}
                  {(isHintFrom || isHintTo) && (
                    <span
                      className={`pointer-events-none absolute inset-1 rounded-lg border-[3px] ${
                        isHintTo
                          ? 'border-[#5B4FE9] bg-[#5B4FE9]/15'
                          : 'border-[#F59E0B] bg-[#F59E0B]/15'
                      }`}
                    />
                  )}

                  {/* Fiery Check warning aura around King */}
                  {inCheckHere && (
                    <span
                      className="pointer-events-none absolute inset-0 z-0 animate-king-fire"
                      style={{
                        background:
                          'radial-gradient(circle, rgba(254,240,138,0.85) 10%, rgba(249,115,22,0.55) 58%, rgba(220,38,38,0.75) 100%)',
                        boxShadow: 'inset 0 0 10px rgba(220,38,38,0.9)',
                      }}
                    >
                      <svg
                        viewBox="0 0 24 32"
                        className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-4 drop-shadow"
                      >
                        <path
                          d="M12 1C15 8 22 13 21 21C20.3 26.8 16.5 31 12 31C7.5 31 3.7 26.8 3 21C2 13 9 8 12 1Z"
                          fill="#F97316"
                        />
                        <path
                          d="M12 10C14 14 17 17 16.5 21.5C16.1 25 14.2 27.5 12 27.5C9.8 27.5 7.9 25 7.5 21.5C7 17 10 14 12 10Z"
                          fill="#FDE047"
                        />
                      </svg>
                    </span>
                  )}

                  {/* Chess Piece */}
                  {piece && (
                    <div
                      draggable={freePlayMode && isInteractive}
                      onDragStart={(e) => handleDragStart(e, r, c)}
                      className={`relative z-10 w-[82%] h-[82%] transition-transform duration-150 ${
                        freePlayMode && isInteractive ? 'cursor-grab active:cursor-grabbing' : ''
                      } ${isSelected ? 'scale-110 -translate-y-0.5' : ''} ${
                        isLastTo ? 'animate-piece-land' : ''
                      }`}
                    >
                      <ChessPieceSvg type={piece.type} color={piece.color} />
                    </div>
                  )}

                  {/* Legal Move Affordances */}
                  {legalMove && !piece && (
                    <span
                      title={isDangerous ? 'انتبه: هذا المربع مراقَب من الخصم' : 'مربع متاح'}
                      className={`pointer-events-none z-10 rounded-full transition-transform duration-150 ${
                        isDangerous
                          ? 'w-[34%] h-[34%] bg-[#F59E0B]/85 ring-2 ring-[#B45309]'
                          : 'w-[30%] h-[30%] bg-[#2B2620]/25'
                      }`}
                    />
                  )}

                  {/* Capture Target Ring */}
                  {legalMove && piece && (
                    <span
                      title={isDangerous ? 'تبادل خطير' : 'يمكنك أكل هذه القطعة'}
                      className={`pointer-events-none absolute inset-[6%] z-10 rounded-full border-[3.5px] ${
                        isDangerous ? 'border-[#F59E0B]' : 'border-[#E15B64]'
                      }`}
                    />
                  )}
                </button>
              );
            })
          )}

          {/* Sandbox Movement Path Arrows Overlay */}
          {sandboxArrows.length > 0 && (
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <marker
                  id="sandbox-arrow-drag"
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.7"
                  refY="2.1"
                  orient="auto"
                >
                  <path d="M 0 0.4 L 3.6 2.1 L 0 3.8 Z" fill="#5B4FE9" />
                </marker>
                <marker
                  id="sandbox-arrow-pattern"
                  markerWidth="3.6"
                  markerHeight="3.6"
                  refX="2.4"
                  refY="1.8"
                  orient="auto"
                >
                  <path d="M 0 0.3 L 3.1 1.8 L 0 3.3 Z" fill="#059669" />
                </marker>
                <marker
                  id="sandbox-arrow-unicorn"
                  markerWidth="3.8"
                  markerHeight="3.8"
                  refX="2.5"
                  refY="1.9"
                  orient="auto"
                >
                  <path d="M 0 0.3 L 3.3 1.9 L 0 3.5 Z" fill="#D97706" />
                </marker>
              </defs>

              {sandboxArrows.map((arrow, idx) => {
                const p1 = toVisualCenter(arrow.from);
                const p2 = toVisualCenter(arrow.to);
                const isDrag = arrow.kind === 'drag';
                const isUnicorn = arrow.kind === 'unicorn';
                const strokeColor = isDrag
                  ? '#5B4FE9'
                  : isUnicorn
                  ? '#D97706'
                  : '#059669';
                const markerId = isDrag
                  ? 'url(#sandbox-arrow-drag)'
                  : isUnicorn
                  ? 'url(#sandbox-arrow-unicorn)'
                  : 'url(#sandbox-arrow-pattern)';

                if (isUnicorn) {
                  // Draw a clean bent L-shaped path or curved jump arc for Unicorn clarity
                  const midX = (p1.x + p2.x) / 2;
                  const midY = Math.min(p1.y, p2.y) - 6;
                  return (
                    <path
                      key={`sb-arrow-${idx}`}
                      d={`M ${p1.x} ${p1.y} Q ${midX} ${Math.max(2, midY)} ${p2.x} ${p2.y}`}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="1.25"
                      strokeLinecap="round"
                      strokeDasharray="2.2 1.6"
                      opacity="0.85"
                      markerEnd={markerId}
                    />
                  );
                }

                return (
                  <line
                    key={`sb-arrow-${idx}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={strokeColor}
                    strokeWidth={isDrag ? '1.9' : '1.25'}
                    strokeLinecap="round"
                    strokeDasharray={isDrag ? '3.2 2' : undefined}
                    className={isDrag ? 'animate-hint-dash opacity-95' : 'opacity-75'}
                    markerEnd={markerId}
                  />
                );
              })}
            </svg>
          )}

          {/* Smart Educational Hint Animated Arrow Overlay */}
          {activeHint && hintFrom && hintTo && (
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full z-20"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              <defs>
                <marker
                  id="hint-arrowhead"
                  markerWidth="4"
                  markerHeight="4"
                  refX="2.5"
                  refY="2"
                  orient="auto"
                >
                  <path d="M 0 0.4 L 3.4 2 L 0 3.6 Z" fill="#5B4FE9" />
                </marker>
              </defs>
              <line
                x1={hintFrom.x}
                y1={hintFrom.y}
                x2={hintTo.x}
                y2={hintTo.y}
                stroke="#5B4FE9"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeDasharray="3.2 2"
                className="animate-hint-dash opacity-90"
                markerEnd="url(#hint-arrowhead)"
              />
            </svg>
          )}

          {/* Visual Sparkle & Unicorn Jump Effects */}
          <MoveEffectsLayer effect={lastEffect} flipped={flipped} />
        </div>
      </div>
    </div>
  );
};

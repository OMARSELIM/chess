import React from 'react';
import { Color, PieceType } from '../engine/chessEngine';

interface ChessPieceSvgProps {
  type: PieceType;
  color: Color;
  className?: string;
}

export const PIECE_GUIDE_DATA: {
  type: PieceType;
  name: string;
  tagline: string;
  rule: string;
  tip: string;
}[] = [
  {
    type: 'n',
    name: 'اليونيكورن (الحصان السحري)',
    tagline: 'يقفز فوق القطع برشاقة على شكل حرف L',
    rule: 'يتحرك خطوتين في اتجاه واحد ثم خطوة واحدة بزاوية قائمة. وهو القطعة الوحيدة التي تستطيع القفز فوق القطع الأخرى!',
    tip: 'اجعل اليونيكورن قريباً من وسط الرقعة ليصل إلى 8 مربعات مختلفة في وقت واحد.',
  },
  {
    type: 'p',
    name: 'البيدق (الجندي الصغير)',
    tagline: 'يتقدم للأمام خطوة خطوة',
    rule: 'يتحرك مربعاً واحداً للأمام (أو مربعين في أول حركة له فقط)، ويأكل القطع بشكل مائل للأمام. وإذا وصل لنهاية الرقعة يتحول إلى ملكة!',
    tip: 'البيدق الصغير يحمي وسط الرقعة ويمهّد الطريق لباقي القطع.',
  },
  {
    type: 'r',
    name: 'القلعة (البرج القوي)',
    tagline: 'تنطلق في خطوط مستقيمة',
    rule: 'تتحرك للأمام والخلف واليمين واليسار بأي عدد من المربعات الفارغة.',
    tip: 'القلعة تحب الصفوف والأعمدة المفتوحة بدون بيادق تعيقها.',
  },
  {
    type: 'b',
    name: 'الفيل',
    tagline: 'ينزلق في المسارات المائلة',
    rule: 'يتحرك قطرياً (بشكل مائل) بأي عدد من المربعات الفارغة، ويبقى دائماً على نفس لون المربعات التي بدأ عليها.',
    tip: 'فيلان معاً يغطيان كل ألوان الرقعة ويشكلان ثنائياً قوياً جداً.',
  },
  {
    type: 'q',
    name: 'الملكة',
    tagline: 'أقوى قطعة على الرقعة!',
    rule: 'تجمع بين قوة القلعة والفيل: تتحرك في كل الاتجاهات (مستقيمة ومائلة) بأي عدد من المربعات الفارغة.',
    tip: 'لا تخرج الملكة مبكراً جداً في بداية اللعب حتى لا يطاردها يونيكورن الخصم!',
  },
  {
    type: 'k',
    name: 'الملك',
    tagline: 'أهم قطعة — يجب حمايته دائماً',
    rule: 'يتحرك مربعاً واحداً في أي اتجاه، ويمكنه القيام بحركة "التبييت" الخاصة مع القلعة للاختباء في أمان.',
    tip: 'احمِ الملك خلف البيادق في الزاوية عن طريق التبييت.',
  },
];

export const ChessPieceSvg: React.FC<ChessPieceSvgProps> = ({
  type,
  color,
  className = 'w-full h-full',
}) => {
  const isWhite = color === 'w';
  const fillMain = isWhite ? '#FFFDF7' : '#2C3144';
  const fillShade = isWhite ? '#EAE0CE' : '#1E2230';
  const strokeMain = isWhite ? '#4A3728' : '#12141D';
  const accentDetail = isWhite ? '#8B684C' : '#F4D58D';
  const hornFill = isWhite ? '#F59E0B' : '#FBBF24';
  const maneFill = isWhite ? '#E15B64' : '#A78BFA';
  const eyeColor = isWhite ? '#2C3144' : '#FFFDF7';

  if (type === 'n') {
    // Custom Unicorn Chess Piece (replaces standard Knight)
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={isWhite ? 'يونيكورن أبيض' : 'يونيكورن أسود'}
      >
        {/* Soft drop shadow */}
        <ellipse cx="32" cy="57" rx="18" ry="3.2" fill="rgba(43,38,32,0.16)" />

        {/* Flowing colorful mane behind neck */}
        <path
          d="M36 16C44 18 49 25 48 33C47 38 45 43 46 47H36C37 38 35 28 36 16Z"
          fill={maneFill}
          stroke={strokeMain}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M41 24C44.5 26 46 30 44.5 34"
          stroke={isWhite ? '#FFFDF7' : '#FDE68A'}
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Unicorn Spiral Horn */}
        <path
          d="M27 16L17 5L32 13.5Z"
          fill={hornFill}
          stroke={strokeMain}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M21.5 9.5L26 11.5M24 12.5L28.5 14"
          stroke={strokeMain}
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Ear */}
        <path
          d="M31.5 14.5L35 9L37.5 16.5Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Unicorn Head & Neck */}
        <path
          d="M20 48C20 42 23 36 27 32C24.5 32.5 21 32 18.5 30.5C15.5 28.8 14.5 25.5 16.2 22.8C17.8 20.3 22 18 26 15.5C29.5 13.3 35.5 13.5 39 17.5C43.5 22.5 43 36 42.5 48H20Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Shading on neck */}
        <path
          d="M37 21C40 26 40 37 39.5 46H34C35 38 35 27 37 21Z"
          fill={fillShade}
          opacity="0.55"
        />

        {/* Muzzle line & friendly eye */}
        <circle cx="26.5" cy="21.5" r="2" fill={eyeColor} />
        <circle cx="27.1" cy="20.9" r="0.7" fill={isWhite ? '#FFFFFF' : '#2C3144'} />
        <circle cx="19" cy="26.5" r="1.1" fill={accentDetail} />

        {/* Pedestal Base */}
        <rect
          x="15"
          y="47.5"
          width="34"
          height="5"
          rx="2.5"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
        <rect
          x="13"
          y="52.5"
          width="38"
          height="4.8"
          rx="2.4"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
      </svg>
    );
  }

  if (type === 'p') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={isWhite ? 'بيدق أبيض' : 'بيدق أسود'}
      >
        <ellipse cx="32" cy="56.5" rx="15" ry="2.8" fill="rgba(43,38,32,0.16)" />
        {/* Body */}
        <path
          d="M23 48C24.5 40 26.5 34 27 29H37C37.5 34 39.5 40 41 48H23Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Collar */}
        <rect
          x="24"
          y="26"
          width="16"
          height="4.2"
          rx="2.1"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.2"
        />
        {/* Head */}
        <circle
          cx="32"
          cy="18.5"
          r="8"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
        />
        <path
          d="M28.5 15.5C29.5 14 31.5 13.5 33.5 14"
          stroke={accentDetail}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Base */}
        <rect
          x="17"
          y="48"
          width="30"
          height="4.5"
          rx="2.2"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.3"
        />
        <rect
          x="15"
          y="52.5"
          width="34"
          height="4.5"
          rx="2.2"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.3"
        />
      </svg>
    );
  }

  if (type === 'r') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={isWhite ? 'قلعة بيضاء' : 'قلعة سوداء'}
      >
        <ellipse cx="32" cy="57" rx="17" ry="3" fill="rgba(43,38,32,0.16)" />
        {/* Tower body */}
        <path
          d="M21 48L23 23H41L43 48H21Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Battlements */}
        <path
          d="M18 11H24V15H29V11H35V15H40V11H46V20L42 23H22L18 20V11Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Stone detail */}
        <line x1="25" y1="31" x2="39" y2="31" stroke={accentDetail} strokeWidth="2" strokeLinecap="round" />
        <line x1="24" y1="39" x2="40" y2="39" stroke={accentDetail} strokeWidth="2" strokeLinecap="round" />
        {/* Base */}
        <rect
          x="16"
          y="47.5"
          width="32"
          height="4.8"
          rx="2.4"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
        <rect
          x="14"
          y="52.3"
          width="36"
          height="4.8"
          rx="2.4"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
      </svg>
    );
  }

  if (type === 'b') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={isWhite ? 'فيل أبيض' : 'فيل أسود'}
      >
        <ellipse cx="32" cy="57" rx="17" ry="3" fill="rgba(43,38,32,0.16)" />
        {/* Top jewel */}
        <circle cx="32" cy="9.5" r="3.2" fill={hornFill} stroke={strokeMain} strokeWidth="2.2" />
        {/* Mitre head */}
        <path
          d="M32 13C24 18 21 26 24 34H40C43 26 40 18 32 13Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Sash cut */}
        <path d="M27 21L36 28" stroke={accentDetail} strokeWidth="2.4" strokeLinecap="round" />
        {/* Body */}
        <path
          d="M24 34H40L42 48H22L24 34Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect
          x="22"
          y="33"
          width="20"
          height="4"
          rx="2"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.2"
        />
        {/* Base */}
        <rect
          x="16"
          y="47.5"
          width="32"
          height="4.8"
          rx="2.4"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
        <rect
          x="14"
          y="52.3"
          width="36"
          height="4.8"
          rx="2.4"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
      </svg>
    );
  }

  if (type === 'q') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={isWhite ? 'ملكة بيضاء' : 'ملكة سوداء'}
      >
        <ellipse cx="32" cy="57" rx="18" ry="3" fill="rgba(43,38,32,0.16)" />
        {/* Crown */}
        <path
          d="M14 21L21 36H43L50 21L40 28L32 14L24 28L14 21Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        {/* Crown jewels */}
        <circle cx="14" cy="19" r="2.6" fill={hornFill} stroke={strokeMain} strokeWidth="1.8" />
        <circle cx="32" cy="12" r="3" fill={maneFill} stroke={strokeMain} strokeWidth="1.8" />
        <circle cx="50" cy="19" r="2.6" fill={hornFill} stroke={strokeMain} strokeWidth="1.8" />
        {/* Skirt */}
        <path
          d="M21 36H43L44 48H20L21 36Z"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line x1="23" y1="41" x2="41" y2="41" stroke={accentDetail} strokeWidth="2" strokeLinecap="round" />
        {/* Base */}
        <rect
          x="15"
          y="47.5"
          width="34"
          height="4.8"
          rx="2.4"
          fill={fillShade}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
        <rect
          x="13"
          y="52.3"
          width="38"
          height="4.8"
          rx="2.4"
          fill={fillMain}
          stroke={strokeMain}
          strokeWidth="2.4"
        />
      </svg>
    );
  }

  // King
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={isWhite ? 'ملك أبيض' : 'ملك أسود'}
    >
      <ellipse cx="32" cy="57" rx="18" ry="3" fill="rgba(43,38,32,0.16)" />
      {/* Royal crown jewel finial (no cross) */}
      <circle
        cx="32"
        cy="13"
        r="4.2"
        fill={hornFill}
        stroke={strokeMain}
        strokeWidth="2.3"
      />
      <circle cx="30.8" cy="11.8" r="1.2" fill="#FFFDF7" opacity="0.85" />
      {/* Crown arches */}
      <path
        d="M17 25C17 19 25 18 32 20.5C39 18 47 19 47 25L43 37H21L17 25Z"
        fill={fillMain}
        stroke={strokeMain}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="27" r="2.2" fill={maneFill} stroke={strokeMain} strokeWidth="1.5" />
      <path
        d="M21 37H43L44 48H20L21 37Z"
        fill={fillMain}
        stroke={strokeMain}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <line x1="22" y1="41.5" x2="42" y2="41.5" stroke={accentDetail} strokeWidth="2.2" strokeLinecap="round" />
      {/* Base */}
      <rect
        x="15"
        y="47.5"
        width="34"
        height="4.8"
        rx="2.4"
        fill={fillShade}
        stroke={strokeMain}
        strokeWidth="2.4"
      />
      <rect
        x="13"
        y="52.3"
        width="38"
        height="4.8"
        rx="2.4"
        fill={fillMain}
        stroke={strokeMain}
        strokeWidth="2.4"
      />
    </svg>
  );
};

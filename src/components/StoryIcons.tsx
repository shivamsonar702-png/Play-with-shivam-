import { BuddyId, ColorKind, ShapeKind, SpellWord } from '../types';
import { COLOR_PALETTE_MAP } from '../data/content';

export function BuddyIcon({ id, className = 'w-8 h-8' }: { id: BuddyId; className?: string }) {
  switch (id) {
    case 'fox':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M9 12L17 22L8 25Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M39 12L31 22L40 25Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="24" cy="27" rx="16" ry="13" fill="#F97316" stroke="#7C2D12" strokeWidth="2.2" />
          <path d="M10 28C14 25 20 27 24 33C28 27 34 25 38 28C36 36 30 40 24 40C18 40 12 36 10 28Z" fill="#FFF7ED" />
          <circle cx="18" cy="24" r="2.2" fill="#1E293B" />
          <circle cx="30" cy="24" r="2.2" fill="#1E293B" />
          <path d="M21 30L24 33L27 30Z" fill="#1E293B" />
        </svg>
      );
    case 'owl':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 16L17 10L21 15" fill="#0284C7" stroke="#075985" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M36 16L31 10L27 15" fill="#0284C7" stroke="#075985" strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="24" cy="27" rx="15" ry="15" fill="#0EA5E9" stroke="#075985" strokeWidth="2.2" />
          <circle cx="18" cy="23" r="6" fill="#FFFFFF" stroke="#075985" strokeWidth="1.8" />
          <circle cx="30" cy="23" r="6" fill="#FFFFFF" stroke="#075985" strokeWidth="1.8" />
          <circle cx="18.5" cy="23" r="2.6" fill="#1E293B" />
          <circle cx="29.5" cy="23" r="2.6" fill="#1E293B" />
          <path d="M21 28L24 33L27 28Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 36Q24 41 32 36" fill="none" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'lion':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#B45309" stroke="#78350F" strokeWidth="2.2" />
          <circle cx="24" cy="25" r="12" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
          <circle cx="19" cy="23" r="2" fill="#1E293B" />
          <circle cx="29" cy="23" r="2" fill="#1E293B" />
          <path d="M22 27.5L24 29.5L26 27.5Z" fill="#78350F" />
          <path d="M19 31.5Q24 35 29 31.5" fill="none" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'frog':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="15" cy="15" r="6" fill="#22C55E" stroke="#166534" strokeWidth="2.2" />
          <circle cx="33" cy="15" r="6" fill="#22C55E" stroke="#166534" strokeWidth="2.2" />
          <ellipse cx="24" cy="28" rx="16" ry="12" fill="#22C55E" stroke="#166534" strokeWidth="2.2" />
          <circle cx="15" cy="15" r="2.5" fill="#1E293B" />
          <circle cx="33" cy="15" r="2.5" fill="#1E293B" />
          <path d="M15 29Q24 36 33 29" fill="none" stroke="#166534" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="14" cy="27" r="2.5" fill="#86EFAC" />
          <circle cx="34" cy="27" r="2.5" fill="#86EFAC" />
        </svg>
      );
    case 'rocket':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M15 28L9 34L17 34Z" fill="#E11D48" stroke="#881337" strokeWidth="2" strokeLinejoin="round" />
          <path d="M33 28L39 34L31 34Z" fill="#E11D48" stroke="#881337" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 6C31 12 33 22 33 34H15C15 22 17 12 24 6Z" fill="#FFF1F2" stroke="#881337" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M24 6C28 9.5 30 13 31.2 17H16.8C18 13 20 9.5 24 6Z" fill="#E11D48" />
          <circle cx="24" cy="24" r="4.5" fill="#38BDF8" stroke="#075985" strokeWidth="2" />
          <path d="M20 34L24 43L28 34Z" fill="#F59E0B" />
        </svg>
      );
  }
}

export function StarIcon({ className = 'w-5 h-5', filled = true }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.4l2.85 5.77 6.37.93-4.61 4.49 1.09 6.35L12 16.94l-5.7 3 1.09-6.35-4.61-4.49 6.37-.93L12 2.4z"
        fill={filled ? '#F59E0B' : '#E5DCCB'}
        stroke={filled ? '#B45309' : '#B6AC9A'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PatternShapeToken({
  shape,
  color,
  size = 44,
}: {
  shape: ShapeKind;
  color: ColorKind;
  size?: number;
}) {
  const palette = COLOR_PALETTE_MAP[color];
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-label={`${palette.name} ${shape}`}>
      {shape === 'circle' && (
        <circle cx="24" cy="24" r="17" fill={palette.fill} stroke={palette.stroke} strokeWidth="3.2" />
      )}
      {shape === 'square' && (
        <rect x="8" y="8" width="32" height="32" rx="6" fill={palette.fill} stroke={palette.stroke} strokeWidth="3.2" />
      )}
      {shape === 'triangle' && (
        <path
          d="M24 7L42 39H6L24 7Z"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
      )}
      {shape === 'star' && (
        <path
          d="M24 5.5l5.4 10.9 12 1.7-8.7 8.5 2.1 12-10.8-5.7-10.8 5.7 2.1-12-8.7-8.5 12-1.7L24 5.5z"
          fill={palette.fill}
          stroke={palette.stroke}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function MathItemIcon({ item, size = 28 }: { item: 'apple' | 'star' | 'leaf'; size?: number }) {
  if (item === 'star') {
    return <StarIcon className="shrink-0" filled />;
  }
  if (item === 'leaf') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
        <path
          d="M5 23C5 11 13 5 23 5C23 15 17 23 5 23Z"
          fill="#22C55E"
          stroke="#166534"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M5 23L17 11" stroke="#166534" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M14 7V4" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14 6C17 3 20 4 21 6C18 8 16 7 14 6Z" fill="#22C55E" />
      <circle cx="14" cy="16" r="8.5" fill="#E11D48" stroke="#9F1239" strokeWidth="2" />
      <circle cx="11" cy="13.5" r="1.8" fill="#FDA4AF" />
    </svg>
  );
}

export function PatternTrainCardArt() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-hidden="true">
      <rect width="400" height="300" fill="#E0F2FE" />
      <circle cx="332" cy="58" r="32" fill="#FDE047" />
      <g fill="#FFFFFF" opacity="0.92">
        <ellipse cx="90" cy="64" rx="34" ry="18" />
        <ellipse cx="116" cy="58" rx="22" ry="16" />
        <ellipse cx="220" cy="48" rx="28" ry="14" />
      </g>
      <path d="M0 198Q110 156 220 196T400 182V300H0Z" fill="#86EFAC" />
      <path d="M0 220Q130 190 250 224T400 206V300H0Z" fill="#22C55E" />
      {/* Track */}
      <rect x="0" y="236" width="400" height="10" fill="#92400E" />
      {[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => (
        <rect key={x} x={x} y="244" width="12" height="12" rx="2" fill="#78350F" />
      ))}
      {/* Car 2 */}
      <rect x="34" y="168" width="84" height="62" rx="10" fill="#FEF3C7" stroke="#B45309" strokeWidth="4" />
      <circle cx="56" cy="236" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
      <circle cx="96" cy="236" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
      <circle cx="76" cy="199" r="16" fill="#E11D48" stroke="#9F1239" strokeWidth="3" />
      {/* Connector */}
      <rect x="118" y="206" width="20" height="8" fill="#475569" />
      {/* Car 1 */}
      <rect x="138" y="168" width="84" height="62" rx="10" fill="#DBEAFE" stroke="#075985" strokeWidth="4" />
      <circle cx="160" cy="236" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
      <circle cx="200" cy="236" r="14" fill="#334155" stroke="#0F172A" strokeWidth="3" />
      <rect x="164" y="183" width="32" height="32" rx="5" fill="#F59E0B" stroke="#B45309" strokeWidth="3" />
      {/* Connector */}
      <rect x="222" y="206" width="20" height="8" fill="#475569" />
      {/* Engine */}
      <rect x="242" y="138" width="52" height="92" rx="8" fill="#15803D" stroke="#0F5C2C" strokeWidth="4" />
      <rect x="252" y="150" width="32" height="28" rx="4" fill="#E0F2FE" stroke="#0F5C2C" strokeWidth="2.5" />
      <rect x="292" y="166" width="66" height="64" rx="10" fill="#E11D48" stroke="#9F1239" strokeWidth="4" />
      <rect x="318" y="134" width="22" height="36" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="3.5" />
      <circle cx="326" cy="116" r="10" fill="#FFFFFF" opacity="0.9" />
      <circle cx="308" cy="100" r="14" fill="#FFFFFF" opacity="0.8" />
      <path d="M358 202L382 230H358Z" fill="#F59E0B" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="268" cy="236" r="16" fill="#334155" stroke="#0F172A" strokeWidth="3" />
      <circle cx="326" cy="236" r="16" fill="#334155" stroke="#0F172A" strokeWidth="3" />
    </svg>
  );
}

export function WordClueIcon({ icon, className = 'w-24 h-24' }: { icon: SpellWord['icon']; className?: string }) {
  switch (icon) {
    case 'cat':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M22 36L28 14L44 28Z" fill="#F59E0B" stroke="#92400E" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M74 36L68 14L52 28Z" fill="#F59E0B" stroke="#92400E" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="48" cy="54" rx="30" ry="26" fill="#FBBF24" stroke="#92400E" strokeWidth="3.5" />
          <circle cx="37" cy="48" r="4" fill="#1E293B" />
          <circle cx="59" cy="48" r="4" fill="#1E293B" />
          <path d="M44 56L48 61L52 56Z" fill="#E11D48" />
          <path d="M18 54H32M18 62H31M78 54H64M78 62H65" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="48"
              y1="10"
              x2="48"
              y2="20"
              stroke="#D97706"
              strokeWidth="5"
              strokeLinecap="round"
              transform={`rotate(${deg} 48 48)`}
            />
          ))}
          <circle cx="48" cy="48" r="24" fill="#FDE047" stroke="#D97706" strokeWidth="3.5" />
          <circle cx="40" cy="45" r="3" fill="#1E293B" />
          <circle cx="56" cy="45" r="3" fill="#1E293B" />
          <path d="M39 55Q48 62 57 55" fill="none" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'bee':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <ellipse cx="40" cy="30" rx="14" ry="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.8" transform="rotate(-20 40 30)" />
          <ellipse cx="58" cy="30" rx="14" ry="10" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.8" transform="rotate(20 58 30)" />
          <ellipse cx="48" cy="54" rx="28" ry="20" fill="#FACC15" stroke="#78350F" strokeWidth="3.5" />
          <rect x="38" y="35" width="9" height="38" fill="#1E293B" />
          <rect x="54" y="36" width="8" height="36" fill="#1E293B" />
          <circle cx="28" cy="50" r="3.5" fill="#1E293B" />
        </svg>
      );
    case 'hat':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M26 58V34C26 24 36 20 48 20C60 20 70 24 70 34V58Z" fill="#0284C7" stroke="#075985" strokeWidth="3.5" />
          <rect x="26" y="47" width="44" height="10" fill="#F59E0B" />
          <ellipse cx="48" cy="60" rx="38" ry="10" fill="#0284C7" stroke="#075985" strokeWidth="3.5" />
        </svg>
      );
    case 'cup':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M68 40H75C81 40 83 45 83 50C83 56 79 60 73 60H67" fill="none" stroke="#E11D48" strokeWidth="6" strokeLinecap="round" />
          <path d="M22 34H68V60C68 72 58 78 45 78C32 78 22 72 22 60V34Z" fill="#FFE4E6" stroke="#9F1239" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="45" cy="34" rx="23" ry="6" fill="#FFF" stroke="#9F1239" strokeWidth="3" />
          <path d="M36 22C34 18 38 15 36 12M48 22C46 18 50 15 48 12" fill="none" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'map':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M14 24L36 18L60 26L82 20V72L60 78L36 70L14 76Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="36" y1="18" x2="36" y2="70" stroke="#D97706" strokeWidth="2.5" />
          <line x1="60" y1="26" x2="60" y2="78" stroke="#D97706" strokeWidth="2.5" />
          <path d="M26 56Q48 36 68 48" fill="none" stroke="#E11D48" strokeWidth="3.5" strokeDasharray="6 5" strokeLinecap="round" />
          <circle cx="68" cy="48" r="5" fill="#E11D48" />
        </svg>
      );
    case 'star':
      return <StarIcon className={className} filled />;
    case 'frog':
      return <BuddyIcon id="frog" className={className} />;
    case 'book':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M16 26C28 22 40 24 48 30V76C40 70 28 68 16 72Z" fill="#E0F2FE" stroke="#075985" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M80 26C68 22 56 24 48 30V76C56 70 68 68 80 72Z" fill="#FFFFFF" stroke="#075985" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M26 42H39M26 52H39M57 42H70M57 52H70" stroke="#0284C7" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'tree':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <rect x="42" y="54" width="12" height="28" rx="3" fill="#92400E" stroke="#78350F" strokeWidth="3" />
          <circle cx="48" cy="36" r="22" fill="#22C55E" stroke="#166534" strokeWidth="3.5" />
          <circle cx="32" cy="46" r="14" fill="#16A34A" stroke="#166534" strokeWidth="3" />
          <circle cx="64" cy="46" r="14" fill="#16A34A" stroke="#166534" strokeWidth="3" />
          <circle cx="42" cy="32" r="4" fill="#E11D48" />
          <circle cx="58" cy="42" r="4" fill="#E11D48" />
        </svg>
      );
    case 'kite':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M48 12L74 38L48 64L22 38Z" fill="#E11D48" stroke="#881337" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M48 12V64M22 38H74" stroke="#FDE047" strokeWidth="3" />
          <path d="M48 64Q38 74 52 80T46 90" fill="none" stroke="#075985" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'boat':
      return (
        <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
          <path d="M48 18V54" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <path d="M48 20L74 48H48Z" fill="#FDE047" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <path d="M16 54H80L68 74H28Z" fill="#0284C7" stroke="#075985" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M12 78Q30 70 48 78T84 78" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function TriviaQuestCardArt() {
  return (
    <svg viewBox="0 0 400 300" className="w-full h-full object-cover" aria-hidden="true">
      <rect width="400" height="300" fill="#FEF3C7" />
      <circle cx="80" cy="68" r="46" fill="#FDE68A" opacity="0.7" />
      <circle cx="332" cy="232" r="54" fill="#E0F2FE" opacity="0.85" />
      {/* Open glowing quiz book */}
      <path d="M90 120Q150 96 200 124V228Q150 202 90 220Z" fill="#FFFFFF" stroke="#075985" strokeWidth="5" strokeLinejoin="round" />
      <path d="M310 120Q250 96 200 124V228Q250 202 310 220Z" fill="#E0F2FE" stroke="#075985" strokeWidth="5" strokeLinejoin="round" />
      {/* Lines inside book */}
      <path d="M114 150H174M114 174H170M226 150H286M226 174H278" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" opacity="0.55" />
      {/* Floating planet & question badge */}
      <circle cx="200" cy="76" r="34" fill="#15803D" stroke="#0F5C2C" strokeWidth="5" />
      <text x="200" y="90" textAnchor="middle" fill="#FFFFFF" fontFamily="Fredoka, sans-serif" fontSize="42" fontWeight="700">?</text>
      {/* Orbit ring */}
      <ellipse cx="300" cy="86" rx="28" ry="10" fill="none" stroke="#D97706" strokeWidth="4" transform="rotate(-18 300 86)" />
      <circle cx="300" cy="86" r="15" fill="#F59E0B" stroke="#B45309" strokeWidth="4" />
      {/* Lightbulb/spark */}
      <circle cx="102" cy="96" r="16" fill="#E11D48" stroke="#9F1239" strokeWidth="4" />
      <circle cx="102" cy="96" r="5" fill="#FEF3C7" />
    </svg>
  );
}

export function StickerEmblem({ id, accent, unlocked }: { id: string; accent: string; unlocked: boolean }) {
  const fill = unlocked ? accent : '#CBD5E1';
  const ring = unlocked ? '#FEF3C7' : '#F1F5F9';
  return (
    <div
      className={`w-16 h-16 rounded-full flex items-center justify-center border-4 transition-transform ${
        unlocked ? 'border-[#FDE68A] shadow-sm' : 'border-[#E2E8F0] opacity-60'
      }`}
      style={{ backgroundColor: ring }}
    >
      <svg viewBox="0 0 36 36" className="w-9 h-9" aria-hidden="true">
        {id.includes('poem') ? (
          <path d="M13 26V11l14-3v15" fill="none" stroke={fill} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        ) : id.includes('bike') ? (
          <g fill="none" stroke={fill} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="10" cy="23" r="4.5" />
            <circle cx="26" cy="23" r="4.5" />
            <path d="M10 23L17 13L26 23M15 13H21" />
          </g>
        ) : id.includes('jungle') ? (
          <path d="M18 6l5 6-3 1 5 6h-5v7h-4v-7h-5l5-6-3-1z" fill={fill} />
        ) : id.includes('highway') ? (
          <g fill={fill}>
            <rect x="7" y="15" width="22" height="9" rx="3" />
            <path d="M11 15l3-5h8l3 5z" />
            <circle cx="12" cy="25" r="3" />
            <circle cx="24" cy="25" r="3" />
          </g>
        ) : id.includes('math') ? (
          <text x="18" y="24" textAnchor="middle" fill={fill} fontFamily="Fredoka, sans-serif" fontSize="18" fontWeight="700">+×</text>
        ) : id.includes('memory') ? (
          <g fill={fill}>
            <rect x="7" y="9" width="10" height="14" rx="2.5" />
            <rect x="19" y="13" width="10" height="14" rx="2.5" opacity="0.78" />
          </g>
        ) : id.includes('arcade') ? (
          <path d="M18 6l5 10-5 14-5-14 5-10z" fill={fill} />
        ) : id.includes('brick') ? (
          <g fill={fill}>
            <rect x="6" y="9" width="11" height="7" rx="2" />
            <rect x="19" y="9" width="11" height="7" rx="2" />
            <rect x="11" y="19" width="14" height="7" rx="2" />
          </g>
        ) : id.includes('trivia') ? (
          <text x="18" y="25" textAnchor="middle" fill={fill} fontFamily="Fredoka, sans-serif" fontSize="22" fontWeight="700">?</text>
        ) : id.includes('pattern') ? (
          <rect x="8" y="12" width="20" height="14" rx="4" fill={fill} />
        ) : id.includes('word') ? (
          <path d="M9 9h18v18H9z" fill="none" stroke={fill} strokeWidth="3" strokeLinejoin="round" />
        ) : (
          <path
            d="M18 5l3.8 7.8 8.6 1.2-6.2 6 1.5 8.5L18 24.4l-7.7 4.1 1.5-8.5-6.2-6 8.6-1.2L18 5z"
            fill={fill}
          />
        )}
      </svg>
    </div>
  );
}

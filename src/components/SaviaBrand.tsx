import React from 'react';
import type { CycleId } from '../data/curriculumCatalog.ts';
import { getTierByGrade, getTierCopy } from '../data/saviaTiers.ts';

interface SaviaLogoProps {
  variant?: 'color' | 'monochrome' | 'light';
  size?: 'sm' | 'md' | 'lg' | 'hero';
  showWordmark?: boolean;
  showMiniSavi?: boolean;
  showDuoBadge?: boolean;
}

/**
 * SAVIA Brand Wordmark matching the official brand visual:
 * Bold rounded Fredoka "SAVIA" with a golden star perched above the "I"
 * and a warm golden-orange smile-arc swoosh underneath, paired with the Savi & Savia duo emblem.
 */
export const SaviaLogo: React.FC<SaviaLogoProps> = ({
  variant = 'color',
  size = 'md',
  showWordmark = true,
  showMiniSavi = false,
  showDuoBadge = false,
}) => {
  const heightClass =
    size === 'sm' ? 'h-7' : size === 'lg' ? 'h-12' : size === 'hero' ? 'h-20 sm:h-24' : 'h-9';
  const wordColor =
    variant === 'light' ? '#FFFFFF' : variant === 'monochrome' ? '#1E1B3A' : '#6256D9';
  const starColor = variant === 'monochrome' ? '#1E1B3A' : '#FFB84D';
  const arcColor = variant === 'monochrome' ? '#1E1B3A' : '#FFB84D';
  const avatarDim = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      {showMiniSavi && (
        <span className="inline-flex items-center -space-x-2 shrink-0">
          <img
            src="/assets/savi/savi_avatar_hd.png"
            alt="Savi"
            referrerPolicy="no-referrer"
            className={`${avatarDim} rounded-full object-cover border-2 border-white ring-1 ring-[#6256D9]/25 bg-white shrink-0 relative z-10`}
          />
          <img
            src="/assets/savi/savia_girl_avatar_hd.png"
            alt="Savia"
            referrerPolicy="no-referrer"
            className={`${avatarDim} rounded-full object-cover border-2 border-white ring-1 ring-[#FF7185]/35 bg-white shrink-0`}
          />
        </span>
      )}
      {showWordmark ? (
        <svg
          viewBox="0 0 215 76"
          className={`${heightClass} w-auto`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="SAVIA"
        >
          <path
            d="M145 3L147.8 9.2L154.5 10L149.4 14.5L150.8 21.1L145 17.7L139.2 21.1L140.6 14.5L135.5 10L142.2 9.2L145 3Z"
            fill={starColor}
          />
          <text
            x="6"
            y="53"
            fill={wordColor}
            fontFamily="Fredoka, Nunito, sans-serif"
            fontWeight="700"
            fontSize="48"
            letterSpacing="-1"
          >
            SAVIA
          </text>
          <path
            d="M24 64C68 57 142 57 188 64"
            stroke={arcColor}
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 64 64"
          className={`${heightClass} w-auto`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect width="64" height="64" rx="18" fill="#6256D9" />
          <path
            d="M46 11L48.3 16.2L53.8 16.8L49.6 20.5L50.8 26L46 23L41.2 26L42.4 20.5L38.2 16.8L43.7 16.2L46 11Z"
            fill="#FFB84D"
          />
          <text
            x="19"
            y="45"
            fill="#FFFFFF"
            fontFamily="Fredoka, sans-serif"
            fontWeight="700"
            fontSize="32"
          >
            S
          </text>
        </svg>
      )}
      {showDuoBadge && (
        <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-[#EFEBFD] border border-[#6256D9]/20 text-[11px] font-bold text-[#6256D9]">
          Duo Savi &amp; Savia
        </span>
      )}
    </span>
  );
};

export type SaviMood =
  | 'primary'
  | 'middle'
  | 'high'
  | 'celebrating'
  | 'thinking'
  | 'explaining'
  | 'encouraging'
  | 'reading'
  | 'tablet';

export type CompanionMode = 'boy' | 'girl' | 'duo';

interface SaviIllustrationProps {
  mood?: SaviMood;
  size?: number;
  companion?: CompanionMode;
}

/**
 * Exact Savi (boy), Savia (girl), and Duo artwork preserved directly from the official SAVIA visual boards.
 */
export const SaviIllustration: React.FC<SaviIllustrationProps> = ({
  mood = 'encouraging',
  size = 84,
  companion = 'duo',
}) => {
  const isCompactAvatar = size <= 64;

  if (isCompactAvatar && companion === 'duo') {
    const dim = Math.max(32, Math.round(size * 0.78));
    return (
      <div className="inline-flex items-center -space-x-2.5 shrink-0">
        <img
          src="/assets/savi/savi_avatar_hd.png"
          alt="Savi"
          referrerPolicy="no-referrer"
          style={{ width: dim, height: dim }}
          className="rounded-full object-cover border-2 border-white ring-1 ring-[#6256D9]/25 bg-white"
        />
        <img
          src="/assets/savi/savia_girl_avatar_hd.png"
          alt="Savia"
          referrerPolicy="no-referrer"
          style={{ width: dim, height: dim }}
          className="rounded-full object-cover border-2 border-white ring-1 ring-[#FF7185]/35 bg-white"
        />
      </div>
    );
  }

  let src = '/src/assets/images/savi_savia_duo_hd_1797539604364.jpg';
  let alt = 'Duo Savi et Savia';

  if (companion === 'boy') {
    alt = 'Mascotte Savi (garçon)';
    src = isCompactAvatar
      ? '/assets/savi/savi_avatar_hd.png'
      : '/src/assets/images/savi_boy_hd_1797539604932.jpg';
  } else if (companion === 'girl') {
    alt = 'Mascotte Savia (fille)';
    src = isCompactAvatar
      ? '/assets/savi/savia_girl_avatar_hd.png'
      : '/src/assets/images/savia_girl_hd_1797539605047.jpg';
  } else {
    alt = 'Duo Savi & Savia';
    src =
      mood === 'tablet' || mood === 'explaining' || mood === 'thinking'
        ? '/src/assets/images/savi_savia_tablet_hd_1797539604435.jpg'
        : '/src/assets/images/savi_savia_duo_hd_1797539604364.jpg';
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`${
        isCompactAvatar
          ? `rounded-full border-2 ${
              companion === 'girl' ? 'border-[#FF7185]/35' : 'border-[#6256D9]/25'
            }`
          : 'rounded-2xl'
      } overflow-hidden bg-white shrink-0 flex items-center justify-center`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`w-full h-full ${isCompactAvatar ? 'object-cover' : 'object-contain'}`}
      />
    </div>
  );
};

/**
 * Hero Stage preserving the exact SAVI mascot from the photo surrounded by
 * floating illustrated educational objects (rocket, planet, math symbols, pencils, stars, trophy).
 */
export const SaviHeroScene: React.FC = () => {
  return (
    <div className="relative w-full min-h-[340px] lg:min-h-[450px] rounded-[32px] bg-gradient-to-br from-[#F9F8FE] via-[#FFFFFF] to-[#FFF6E5] border border-[#6256D9]/15 overflow-hidden flex items-center justify-center p-4 sm:p-6 shadow-sm">
      {/* Soft radial depth circles */}
      <div
        className="absolute -top-10 -right-10 w-56 h-56 rounded-full bg-[#6256D9]/10 pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute -bottom-12 -left-10 w-52 h-52 rounded-full bg-[#46C7A5]/12 pointer-events-none"
        aria-hidden="true"
      />

      {/* Floating Rocket (top-left) */}
      <div
        className="hidden sm:flex absolute top-5 left-5 w-12 h-12 rounded-2xl bg-white shadow-sm border border-[#FF7185]/25 items-center justify-center animate-savia-float"
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
          <path d="M18 4C23 8 25 15 24 22L18 26L12 22C11 15 13 8 18 4Z" fill="#FF7185" />
          <circle cx="18" cy="14" r="3.2" fill="#FFFFFF" />
          <path d="M12 18L7 22L11 24Z" fill="#6256D9" />
          <path d="M24 18L29 22L25 24Z" fill="#6256D9" />
          <path d="M15 26L18 32L21 26Z" fill="#FFB84D" />
        </svg>
      </div>

      {/* Floating Small Planet (top-right) */}
      <div
        className="hidden sm:flex absolute top-6 right-6 w-12 h-12 rounded-2xl bg-white shadow-sm border border-[#46C7A5]/30 items-center justify-center animate-savia-float-alt"
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none">
          <circle cx="18" cy="18" r="8.5" fill="#46C7A5" />
          <ellipse
            cx="18"
            cy="18"
            rx="15"
            ry="4.5"
            transform="rotate(-22 18 18)"
            stroke="#FFB84D"
            strokeWidth="2.4"
          />
        </svg>
      </div>

      {/* Floating Math Symbols (mid-left) */}
      <div
        className="hidden sm:flex absolute top-1/2 -translate-y-1/2 left-4 px-2.5 py-2 rounded-2xl bg-white/95 shadow-sm border border-[#6256D9]/20 font-display font-bold text-sm text-[#6256D9] animate-savia-float-alt"
        aria-hidden="true"
      >
        π + =
      </div>

      {/* Floating Pencils & Books (bottom-left) */}
      <div
        className="hidden sm:flex absolute bottom-6 left-6 w-12 h-12 rounded-2xl bg-white shadow-sm border border-[#FFB84D]/35 items-center justify-center animate-savia-float"
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
          <path d="M8 25L24 9L28 13L12 29L7 30L8 25Z" fill="#FFB84D" />
          <path d="M22 11L26 15" stroke="#FF7185" strokeWidth="3" />
          <path d="M7 30L10 29L8 27Z" fill="#1E1B3A" />
        </svg>
      </div>

      {/* Floating Trophy (bottom-right) */}
      <div
        className="hidden sm:flex absolute bottom-6 right-6 w-12 h-12 rounded-2xl bg-white shadow-sm border border-[#FFB84D]/40 items-center justify-center animate-savia-twinkle"
        aria-hidden="true"
      >
        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none">
          <path d="M11 8H25V16C25 20 22 23 18 23C14 23 11 20 11 16V8Z" fill="#FFB84D" />
          <path d="M11 10H7C7 14 9 16 11 16" stroke="#FFB84D" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M25 10H29C29 14 27 16 25 16" stroke="#FFB84D" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="16" y="23" width="4" height="5" fill="#6256D9" />
          <rect x="12" y="28" width="12" height="3.5" rx="1.5" fill="#6256D9" />
        </svg>
      </div>

      {/* Duo badge (bottom-center) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-white/95 border border-[#6256D9]/25 shadow-sm flex items-center gap-2 whitespace-nowrap">
        <span className="inline-flex items-center -space-x-1.5">
          <img
            src="/assets/savi/savi_avatar_hd.png"
            alt="Savi"
            referrerPolicy="no-referrer"
            className="w-5 h-5 rounded-full object-cover border border-white"
          />
          <img
            src="/assets/savi/savia_girl_avatar_hd.png"
            alt="Savia"
            referrerPolicy="no-referrer"
            className="w-5 h-5 rounded-full object-cover border border-white"
          />
        </span>
        <span className="font-display font-bold text-xs text-[#6256D9]">
          Commençons l&apos;apprentissage avec Savi et Savia
        </span>
      </div>

      {/* High-definition Hero Savi & Savia Duo */}
      <img
        src="/src/assets/images/savi_savia_hero_hd_1797539602636.jpg"
        alt="Savi et Savia avec leurs ordinateurs portables, livres et diplôme"
        referrerPolicy="no-referrer"
        className="relative z-10 w-full max-w-[480px] max-h-[400px] object-contain rounded-2xl pb-4"
      />
    </div>
  );
};

/**
 * Illustrated Treasure Chest & Achievement Stars for the "Les défis SAVIA" gamification section.
 */
export const SaviaTreasureChest: React.FC = () => (
  <svg
    viewBox="0 0 220 170"
    className="w-48 sm:w-56 h-auto"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Coffre aux trésors des défis SAVIA"
  >
    <ellipse cx="110" cy="148" rx="84" ry="14" fill="#6256D9" fillOpacity="0.16" />
    {/* Floating stars above chest */}
    <path
      d="M110 14L114 23L124 24L116 31L118 41L110 36L102 41L104 31L96 24L106 23L110 14Z"
      fill="#FFB84D"
      className="animate-savia-twinkle"
    />
    <path
      d="M54 34L57 40L64 41L59 46L60 52L54 49L48 52L49 46L44 41L51 40L54 34Z"
      fill="#46C7A5"
      className="animate-savia-float"
    />
    <path
      d="M168 32L171 38L178 39L173 44L174 50L168 47L162 50L163 44L158 39L165 38L168 32Z"
      fill="#FF7185"
      className="animate-savia-float-alt"
    />

    {/* Chest Lid */}
    <path
      d="M44 74C44 54 62 46 110 46C158 46 176 54 176 74H44Z"
      fill="#6256D9"
      stroke="#1E1B3A"
      strokeWidth="3"
    />
    {/* Golden glow inside */}
    <rect x="48" y="70" width="124" height="14" rx="4" fill="#FFB84D" />
    {/* Chest Base */}
    <rect
      x="44"
      y="78"
      width="132"
      height="64"
      rx="14"
      fill="#7A6EE8"
      stroke="#1E1B3A"
      strokeWidth="3"
    />
    {/* Gold Bands */}
    <rect x="66" y="48" width="12" height="94" rx="4" fill="#FFB84D" />
    <rect x="142" y="48" width="12" height="94" rx="4" fill="#FFB84D" />
    {/* Center Lock */}
    <rect
      x="97"
      y="68"
      width="26"
      height="30"
      rx="8"
      fill="#FFB84D"
      stroke="#1E1B3A"
      strokeWidth="2.5"
    />
    <circle cx="110" cy="81" r="4" fill="#1E1B3A" />
    <path d="M108 83L107 91H113L112 83H108Z" fill="#1E1B3A" />
  </svg>
);

/**
 * Tunisian Coastal Skyline + Purple Wave Banner Artwork.
 */
export const TunisiaAmbitionScene: React.FC = () => (
  <svg
    viewBox="0 0 640 240"
    className="w-full h-full object-cover"
    preserveAspectRatio="xMidYMid slice"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="skyTunisia" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D6ECFF" />
        <stop offset="100%" stopColor="#F5F3EC" />
      </linearGradient>
      <linearGradient id="purpleWave" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#6256D9" />
        <stop offset="100%" stopColor="#7C6EF2" />
      </linearGradient>
    </defs>
    <rect width="640" height="240" fill="url(#skyTunisia)" />
    <ellipse cx="110" cy="48" rx="48" ry="14" fill="#FFFFFF" fillOpacity="0.8" />
    <ellipse cx="520" cy="40" rx="54" ry="16" fill="#FFFFFF" fillOpacity="0.75" />
    <rect x="0" y="152" width="640" height="45" fill="#7AC6F5" fillOpacity="0.45" />

    <g transform="translate(320 62)">
      <rect x="115" y="18" width="24" height="85" rx="3" fill="#FFFFFF" />
      <path d="M115 18L127 2L139 18H115Z" fill="#7AB8F5" />
      <rect x="123" y="34" width="8" height="14" rx="4" fill="#6256D9" fillOpacity="0.55" />
      <rect x="40" y="54" width="80" height="52" rx="4" fill="#FFFFFF" />
      <path d="M58 54C58 34 102 34 102 54Z" fill="#7AB8F5" />
      <rect x="145" y="48" width="110" height="58" rx="4" fill="#FFFFFF" />
      <path d="M170 48C170 28 214 28 214 48Z" fill="#E3F0FF" />
      <rect x="65" y="72" width="14" height="22" rx="7" fill="#6256D9" fillOpacity="0.55" />
      <rect x="184" y="68" width="16" height="24" rx="8" fill="#6256D9" fillOpacity="0.55" />
      <ellipse cx="26" cy="102" rx="44" ry="16" fill="#46C7A5" />
      <ellipse cx="255" cy="104" rx="50" ry="16" fill="#46C7A5" />
    </g>

    <path d="M0 175C160 140 420 145 640 178V240H0V175Z" fill="url(#purpleWave)" />
    <path
      d="M594 185L597.5 193.5L606.5 194.5L599.8 200.5L601.8 209.5L594 204.8L586.2 209.5L588.2 200.5L581.5 194.5L590.5 193.5L594 185Z"
      fill="#FFB84D"
    />
  </svg>
);

export const SaviaMascot: React.FC<{
  cycle: CycleId;
  gradeCode?: string;
  message?: string;
  mood?: SaviMood;
  companion?: CompanionMode;
}> = ({ cycle, gradeCode, message, mood, companion = 'boy' }) => {
  const defaultGrade =
    gradeCode || (cycle === 'primaire' ? 'CE1' : cycle === 'college' ? '4e' : 'Terminale');
  const tier = getTierByGrade(defaultGrade);
  const resolvedGender = companion === 'girl' ? 'girl' : 'boy';
  const copy = getTierCopy(tier, resolvedGender);
  const companionName =
    companion === 'duo' ? 'Savi & Savia' : copy.companionName;

  if (cycle === 'lycee' || tier.id === 'coach') {
    return (
      <div className="flex items-center gap-3.5 px-5 py-3.5 rounded-2xl bg-white border border-[#6256D9]/20 shadow-sm">
        <div className="w-10 h-10 rounded-xl bg-[#6256D9] text-[#FFB84D] flex items-center justify-center shrink-0">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2L14.8 8.2L21.5 9L16.5 13.5L17.9 20L12 16.6L6.1 20L7.5 13.5L2.5 9L9.2 8.2L12 2Z" />
          </svg>
        </div>
        <div>
          <p className="text-xs font-bold text-[#6256D9]">
            Palier {tier.stepNumber} · {tier.name} ({companionName}) · {tier.gradesRange}
          </p>
          <p className="text-sm text-[#1E1B3A] font-semibold">
            {message || copy.greeting}
          </p>
        </div>
      </div>
    );
  }

  const resolvedMood: SaviMood = mood || (cycle === 'primaire' ? 'primary' : 'middle');

  return (
    <div className="flex items-center gap-4 px-5 py-3.5 rounded-2xl bg-white border border-[#6256D9]/20 shadow-sm">
      <SaviIllustration mood={resolvedMood} size={68} companion={companion} />
      <div>
        <p className="text-xs font-bold text-[#6256D9]">
          Palier {tier.stepNumber} · {tier.name} · {companionName} ({tier.roleTitle})
        </p>
        <p className="text-sm text-[#1E1B3A] font-semibold">
          {message || copy.greeting}
        </p>
      </div>
    </div>
  );
};

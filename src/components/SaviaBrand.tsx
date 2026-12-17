import React from 'react';
import type { CycleId } from '../data/curriculumCatalog.ts';

interface SaviaLogoProps {
  variant?: 'color' | 'monochrome' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

export const SaviaLogo: React.FC<SaviaLogoProps> = ({
  variant = 'color',
  size = 'md',
  showWordmark = true,
}) => {
  const iconDims = size === 'sm' ? 28 : size === 'lg' ? 42 : 34;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const bgFill =
    variant === 'monochrome'
      ? '#0B2D5B'
      : variant === 'light'
        ? '#FFFFFF'
        : '#0B2D5B';
  const leafFill =
    variant === 'monochrome'
      ? '#FFFFFF'
      : variant === 'light'
        ? '#00B4A6'
        : '#00B4A6';
  const arcStroke =
    variant === 'monochrome'
      ? '#E2E8F0'
      : variant === 'light'
        ? '#0B2D5B'
        : '#D6F5E3';
  const starFill =
    variant === 'monochrome'
      ? '#FFFFFF'
      : variant === 'light'
        ? '#FF8C42'
        : '#F4C430';
  const wordColor =
    variant === 'light' ? 'text-white' : 'text-[#0B2D5B]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <svg
        width={iconDims}
        height={iconDims}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect width="64" height="64" rx="16" fill={bgFill} />
        {/* Stylized growth leaf */}
        <path
          d="M15 47C21 33 29 25 42 20C39 33 30 43 15 47Z"
          fill={leafFill}
        />
        {/* Stylized human progression arc */}
        <path
          d="M21 49C26 39 34 33 46 29"
          stroke={arcStroke}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Achievement star */}
        <path
          d="M46 11L48.3 16.2L53.8 16.8L49.6 20.5L50.8 26L46 23L41.2 26L42.4 20.5L38.2 16.8L43.7 16.2L46 11Z"
          fill={starFill}
        />
      </svg>
      {showWordmark && (
        <span className={`font-display font-extrabold tracking-tight ${textSize} ${wordColor}`}>
          SAVIA
        </span>
      )}
    </span>
  );
};

export const SaviaMascot: React.FC<{ cycle: CycleId; message?: string }> = ({
  cycle,
  message,
}) => {
  if (cycle === 'lycee') {
    return (
      <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-[#0B2D5B]/15">
        <div className="w-9 h-9 rounded-lg bg-[#0B2D5B] text-[#F4C430] flex items-center justify-center shrink-0">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 2L14.8 8.2L21.5 9L16.5 13.5L17.9 20L12 16.6L6.1 20L7.5 13.5L2.5 9L9.2 8.2L12 2Z" />
          </svg>
        </div>
        <p className="text-sm text-[#0B2D5B] font-medium">
          {message || 'Cap sur tes objectifs : chaque session régulière consolide tes acquis.'}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3.5 px-4 py-3 rounded-2xl bg-[#D6F5E3]/45 border border-[#00B4A6]/25">
      <svg width="42" height="42" viewBox="0 0 64 64" fill="none" className="shrink-0" aria-hidden="true">
        <circle cx="32" cy="36" r="20" fill="#00B4A6" />
        <path d="M32 16C32 9 39 5 45 7C43 13 38 17 32 16Z" fill="#0B2D5B" />
        <path d="M32 16C29 10 23 7 18 9C20 14 26 17 32 16Z" fill="#F4C430" />
        <circle cx="25" cy="35" r="3" fill="#FFFDF7" />
        <circle cx="39" cy="35" r="3" fill="#FFFDF7" />
        <circle cx="25" cy="35" r="1.4" fill="#0B2D5B" />
        <circle cx="39" cy="35" r="1.4" fill="#0B2D5B" />
        <path d="M26 43C29 46 35 46 38 43" stroke="#FFFDF7" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
      <div>
        <p className="text-xs font-bold text-[#00B4A6]">
          {cycle === 'primaire' ? 'Savi t’encourage' : 'Cap SAVIA'}
        </p>
        <p className="text-sm text-[#0B2D5B] font-semibold">
          {message || 'Tu progresses ! Chaque jour, un pas vers la réussite.'}
        </p>
      </div>
    </div>
  );
};

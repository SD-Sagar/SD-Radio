import { useState } from 'react';
import { getStationInitials, sanitizeImageUrl } from '../../utils/formatters';

interface StationAvatarProps {
  name: string;
  favicon?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs rounded-lg',
  md: 'h-11 w-11 text-sm rounded-xl',
  lg: 'h-14 w-14 text-base rounded-2xl',
  xl: 'h-24 w-24 sm:h-28 sm:w-28 text-2xl rounded-3xl',
};

const PALETTES = [
  'from-sky-500/25 via-indigo-500/20 to-slate-800/80 text-sky-200',
  'from-violet-500/25 via-blue-500/20 to-slate-800/80 text-violet-200',
  'from-indigo-400/25 via-slate-600/25 to-slate-800/80 text-indigo-100',
  'from-cyan-500/20 via-indigo-500/20 to-slate-800/80 text-cyan-100',
  'from-amber-200/20 via-indigo-500/20 to-slate-800/80 text-champagne',
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function StationAvatar({
  name,
  favicon,
  size = 'md',
  className = '',
}: StationAvatarProps) {
  const safeUrl = sanitizeImageUrl(favicon);
  const [imgFailed, setImgFailed] = useState(false);

  const palette = PALETTES[hashName(name) % PALETTES.length];
  const initials = getStationInitials(name);

  if (safeUrl && !imgFailed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden border border-hairline bg-slate-surface/80 flex items-center justify-center ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={safeUrl}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-hairline-strong bg-gradient-to-br ${palette} font-display font-semibold tracking-tight flex items-center justify-center select-none ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}

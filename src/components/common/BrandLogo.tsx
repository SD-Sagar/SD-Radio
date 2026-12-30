interface BrandLogoProps {
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, showTagline = false, className = '' }: BrandLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div className="relative shrink-0 h-9 w-9 rounded-xl overflow-hidden border border-hairline-strong bg-graphite/80 shadow-md">
        <img
          src="/favicon.svg"
          alt="SD-Radio monogram"
          className="h-full w-full object-contain"
          draggable={false}
        />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-display text-[1.06rem] font-bold tracking-tight text-ink">
              SD<span className="text-arc-bright">-</span>Radio
            </span>
          </div>
          {showTagline && (
            <span className="mt-1 text-[0.68rem] font-medium tracking-[0.12em] uppercase text-ink-muted truncate">
              Tune Into The World
            </span>
          )}
        </div>
      )}
    </div>
  );
}

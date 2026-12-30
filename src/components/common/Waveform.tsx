interface WaveformProps {
  active: boolean;
  bars?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const HEIGHT_CLASSES = {
  xs: 'h-3',
  sm: 'h-4',
  md: 'h-6',
  lg: 'h-10',
};

const WIDTH_CLASSES = {
  xs: 'w-[2px]',
  sm: 'w-[2.5px]',
  md: 'w-[3px]',
  lg: 'w-[4px]',
};

export function Waveform({
  active,
  bars = 4,
  size = 'sm',
  className = '',
}: WaveformProps) {
  const delays = ['0ms', '180ms', '90ms', '260ms', '130ms', '320ms', '50ms', '210ms'];
  return (
    <div
      className={`inline-flex items-end gap-[2.5px] ${HEIGHT_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <span
          key={idx}
          className={`${WIDTH_CLASSES[size]} h-full rounded-full bg-gradient-to-t from-arc via-arc-bright to-violet-accent transition-opacity ${
            active ? 'sd-wave-bar' : 'sd-wave-bar-paused'
          }`}
          style={{
            animationDelay: delays[idx % delays.length],
            animationDuration: `${0.95 + (idx % 3) * 0.2}s`,
          }}
        />
      ))}
    </div>
  );
}

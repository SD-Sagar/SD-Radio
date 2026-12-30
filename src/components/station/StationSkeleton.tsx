interface StationSkeletonGridProps {
  count?: number;
}

export function StationSkeletonGrid({ count = 8 }: StationSkeletonGridProps) {
  return (
    <div className="sd-station-grid" aria-busy="true" aria-label="Loading stations">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="sd-panel-subtle rounded-2xl p-3.5 sm:p-4 space-y-3"
        >
          <div className="flex items-start gap-3">
            <div className="sd-skeleton h-11 w-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2 pt-0.5">
              <div className="sd-skeleton h-4 w-4/5 rounded-md" />
              <div className="sd-skeleton h-3 w-1/2 rounded-md" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="sd-skeleton h-5 w-16 rounded-full" />
            <div className="sd-skeleton h-5 w-14 rounded-full" />
          </div>
          <div className="pt-2 border-t border-hairline/50 flex items-center justify-between">
            <div className="sd-skeleton h-9 w-20 rounded-xl" />
            <div className="flex gap-1.5">
              <div className="sd-skeleton h-8 w-8 rounded-lg" />
              <div className="sd-skeleton h-8 w-8 rounded-lg" />
              <div className="sd-skeleton h-8 w-8 rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

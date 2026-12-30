import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, ChevronDown, Loader2, Radio, RefreshCw } from 'lucide-react';
import { DEFAULT_PAGE_SIZE } from '../../constants/radio';
import { useAppSelector } from '../../hooks/useStore';
import type { RadioStation, StationQueryParams } from '../../models/stationModel';
import { radioBrowserService } from '../../services/radioBrowserService';
import { StationCard } from '../station/StationCard';
import { StationSkeletonGrid } from '../station/StationSkeleton';

interface StationBrowserSectionProps {
  query: Omit<StationQueryParams, 'limit' | 'offset'>;
  pageSize?: number;
  emptyMessage?: string;
  emptyHint?: string;
  onResetFilters?: () => void;
  heading?: string;
}

export function StationBrowserSection({
  query,
  pageSize = DEFAULT_PAGE_SIZE,
  emptyMessage = 'No stations matched your filters.',
  emptyHint = 'Try broadening your search, removing a category filter, or switching regions.',
  onResetFilters,
  heading,
}: StationBrowserSectionProps) {
  const compactCards = useAppSelector((s) => s.preferences.compactCards);
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const queryKey = JSON.stringify(query);

  const fetchBatch = useCallback(
    async (nextOffset: number, append: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
        setError(null);
      }

      try {
        const parsedQuery = JSON.parse(queryKey) as Omit<StationQueryParams, 'limit' | 'offset'>;
        const batch = await radioBrowserService.searchStations(
          {
            ...parsedQuery,
            limit: pageSize,
            offset: nextOffset,
            hidebroken: true,
          },
          controller.signal
        );

        if (controller.signal.aborted) return;

        setStations((prev) => {
          if (!append) return batch;
          const existing = new Set(prev.map((s) => s.stationuuid));
          return [...prev, ...batch.filter((s) => !existing.has(s.stationuuid))];
        });
        setOffset(nextOffset + batch.length);
        setHasMore(batch.length === pageSize);
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load stations from the radio directory.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [pageSize, queryKey]
  );

  useEffect(() => {
    void fetchBatch(0, false);
    return () => {
      abortRef.current?.abort();
    };
  }, [fetchBatch]);

  if (loading) {
    return <StationSkeletonGrid count={Math.min(pageSize, 12)} />;
  }

  if (error) {
    return (
      <div className="sd-panel-subtle rounded-2xl p-6 text-center space-y-3">
        <AlertCircle className="h-8 w-8 text-rose-signal mx-auto" />
        <p className="font-display text-base font-semibold text-ink">
          Directory Connection Issue
        </p>
        <p className="text-sm text-ink-secondary max-w-md mx-auto">{error}</p>
        <button
          type="button"
          onClick={() => void fetchBatch(0, false)}
          className="sd-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  if (stations.length === 0) {
    return (
      <div className="sd-panel-subtle rounded-2xl p-8 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-surface border border-hairline">
          <Radio className="h-5 w-5 text-ink-muted" />
        </div>
        <h3 className="font-display text-base font-semibold text-ink">{emptyMessage}</h3>
        <p className="text-sm text-ink-muted max-w-md mx-auto">{emptyHint}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-elevated/60 px-4 py-2 text-xs font-medium text-ink hover:bg-frost/60 cursor-pointer"
          >
            Reset Filters
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {heading && (
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink">{heading}</h2>
          <span className="text-xs font-mono text-ink-muted">{stations.length} loaded</span>
        </div>
      )}

      <div className="sd-station-grid sd-fade-up">
        {stations.map((station) => (
          <StationCard
            key={station.stationuuid}
            station={station}
            queue={stations}
            compact={compactCards}
          />
        ))}
      </div>

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void fetchBatch(offset, true)}
            className="inline-flex items-center gap-2 rounded-xl border border-hairline-strong bg-graphite/75 px-6 py-2.5 text-sm font-medium text-ink hover:border-arc/40 hover:bg-elevated/70 disabled:opacity-60 transition cursor-pointer min-h-[42px]"
          >
            {loadingMore ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-arc-bright" />
                Loading more…
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4 text-arc-bright" />
                Load more stations
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}

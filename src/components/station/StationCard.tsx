import { Heart, Loader2, Pause, Play, Share2, ListPlus, Radio } from 'lucide-react';
import { playerController } from '../../controllers/playerController';
import { sharingController } from '../../controllers/sharingController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { getStationPrimaryTag, type RadioStation } from '../../models/stationModel';
import { toggleFavorite } from '../../redux/slices/librarySlice';
import { pushToast, setAddToPlaylistStation } from '../../redux/slices/uiSlice';
import { capitalizeWords, countryCodeToFlag } from '../../utils/formatters';
import { Waveform } from '../common/Waveform';
import { StationAvatar } from './StationAvatar';

interface StationCardProps {
  station: RadioStation;
  queue?: RadioStation[];
  compact?: boolean;
}

export function StationCard({ station, queue, compact = false }: StationCardProps) {
  const dispatch = useAppDispatch();
  const currentStation = useAppSelector((s) => s.player.currentStation);
  const status = useAppSelector((s) => s.player.status);
  const isFavorite = useAppSelector((s) =>
    s.library.favorites.some((f) => f.stationuuid === station.stationuuid)
  );

  const isCurrent = currentStation?.stationuuid === station.stationuuid;
  const isPlaying = isCurrent && status === 'playing';
  const isLoading = isCurrent && (status === 'loading' || status === 'buffering');

  const flag = countryCodeToFlag(station.countrycode);
  const primaryTag = getStationPrimaryTag(station);
  const locationText = [station.state, station.country].filter(Boolean).join(', ') || 'Global';
  const languageText = station.language ? capitalizeWords(station.language.split(',')[0]) : '';

  const handlePlay = () => {
    void playerController.playStation(station, queue);
  };

  const handleFavorite = () => {
    dispatch(toggleFavorite(station));
    dispatch(
      pushToast({
        message: isFavorite
          ? `Removed "${station.name}" from favorites.`
          : `Saved "${station.name}" to favorites.`,
        tone: isFavorite ? 'info' : 'success',
      })
    );
  };

  const handleShare = () => {
    void sharingController.shareStation(station);
  };

  return (
    <article
      className={`sd-panel-interactive group relative flex flex-col justify-between rounded-2xl ${
        compact ? 'p-3' : 'p-3.5 sm:p-4'
      } ${
        isCurrent
          ? 'border-arc/45 shadow-[0_0_24px_-12px_rgba(96,165,250,0.65)]'
          : ''
      }`}
    >
      {/* Top row: Avatar + Meta */}
      <div className="flex items-start gap-3 min-w-0">
        <button
          type="button"
          onClick={handlePlay}
          aria-label={isPlaying ? `Pause ${station.name}` : `Play ${station.name}`}
          className="relative shrink-0 rounded-xl cursor-pointer focus-visible:outline-arc"
        >
          <StationAvatar
            name={station.name}
            favicon={station.favicon}
            size={compact ? 'sm' : 'md'}
          />
          <span
            className={`absolute inset-0 flex items-center justify-center rounded-xl bg-void/55 transition-opacity ${
              isCurrent
                ? 'opacity-100'
                : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100'
            }`}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-arc-bright" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 fill-ink text-ink" />
            ) : (
              <Play className="h-4 w-4 fill-ink text-ink ml-0.5" />
            )}
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-[0.94rem] font-semibold leading-snug text-ink line-clamp-2 break-words">
              {station.name}
            </h3>
            {isPlaying && (
              <Waveform active bars={3} size="xs" className="mt-1 shrink-0" />
            )}
          </div>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary truncate">
            <span aria-hidden="true" className="shrink-0">
              {flag}
            </span>
            <span className="truncate">{locationText}</span>
          </p>
        </div>
      </div>

      {/* Metadata pills */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[0.68rem]">
        <span className="inline-flex items-center rounded-full border border-hairline bg-elevated/55 px-2 py-0.5 font-medium text-ink-secondary truncate max-w-[8.5rem]">
          {primaryTag}
        </span>
        {languageText && (
          <span className="inline-flex items-center rounded-full border border-hairline bg-graphite/70 px-2 py-0.5 text-ink-muted truncate max-w-[7.5rem]">
            {languageText}
          </span>
        )}
        {station.frequency && (
          <span className="inline-flex items-center gap-1 rounded-full border border-champagne/30 bg-champagne/10 px-2 py-0.5 font-mono font-medium text-champagne">
            <Radio className="h-2.5 w-2.5" />
            {station.frequency}
          </span>
        )}
        {station.bitrate > 0 && !compact && (
          <span className="inline-flex items-center rounded-full px-1.5 py-0.5 font-mono text-ink-muted">
            {station.bitrate}k
          </span>
        )}
      </div>

      {/* Action bar — generous touch targets */}
      <div className="mt-3 pt-2.5 border-t border-hairline/70 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={handlePlay}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer min-h-[36px] ${
            isPlaying
              ? 'bg-arc/20 text-arc-bright border border-arc/40'
              : 'sd-btn-primary'
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Tuning</span>
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              <span>Live</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            aria-pressed={isFavorite}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer ${
              isFavorite
                ? 'text-rose-signal bg-rose-signal/12 hover:bg-rose-signal/20'
                : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => dispatch(setAddToPlaylistStation(station))}
            aria-label={`Add ${station.name} to playlist`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            <ListPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${station.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:text-arc-bright hover:bg-elevated/60 transition cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

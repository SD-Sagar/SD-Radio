import {
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Share2,
  SkipBack,
  SkipForward,
  Flag,
  Music2,
  Copy,
} from 'lucide-react';
import { playerController } from '../../controllers/playerController';
import { sharingController } from '../../controllers/sharingController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { toggleFavorite } from '../../redux/slices/librarySlice';
import { pushToast, setAddToPlaylistStation } from '../../redux/slices/uiSlice';
import { formatNowPlayingLabel } from '../../services/nowPlayingService';
import { capitalizeWords, countryCodeToFlag, formatDuration } from '../../utils/formatters';
import { Waveform } from '../common/Waveform';
import { StationAvatar } from '../station/StationAvatar';

export function DesktopPlayerPanel() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.player.isPanelOpenDesktop);
  const station = useAppSelector((s) => s.player.currentStation);
  const status = useAppSelector((s) => s.player.status);
  const error = useAppSelector((s) => s.player.error);
  const elapsed = useAppSelector((s) => s.player.elapsedSeconds);
  const nowPlaying = useAppSelector((s) => s.player.nowPlaying);
  const queue = useAppSelector((s) => s.player.queue);
  const isFavorite = useAppSelector((s) =>
    station ? s.library.favorites.some((f) => f.stationuuid === station.stationuuid) : false
  );

  if (!isOpen || !station) return null;

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading' || status === 'buffering';
  const isError = status === 'error';
  const trackLabel = isPlaying ? formatNowPlayingLabel(nowPlaying) : null;

  const copySongName = async () => {
    if (!trackLabel) return;
    try {
      await navigator.clipboard.writeText(trackLabel);
      dispatch(pushToast({ message: `Copied "${trackLabel}"`, tone: 'success' }));
    } catch {
      dispatch(pushToast({ message: 'Could not copy song name.', tone: 'warning' }));
    }
  };

  return (
    <aside
      aria-label="Receiver details"
      className="hidden xl:flex flex-col w-[20.5rem] shrink-0 border-l border-hairline bg-obsidian/70 backdrop-blur-xl sticky top-0 h-dvh overflow-y-auto p-5 pb-24"
    >
      <div className="flex items-center justify-between mb-5">
        <span className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
          Receiver Unit
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.68rem] font-mono ${
            isError
              ? 'bg-rose-signal/15 text-rose-signal border border-rose-signal/30'
              : isPlaying
              ? 'bg-emerald-signal/12 text-emerald-signal border border-emerald-signal/30'
              : 'bg-elevated/60 text-ink-muted border border-hairline'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              isError ? 'bg-rose-signal' : isPlaying ? 'bg-emerald-signal animate-pulse' : 'bg-ink-muted'
            }`}
          />
          {isError ? 'OFFLINE' : isPlaying ? 'LIVE' : isLoading ? 'TUNING' : 'STANDBY'}
        </span>
      </div>

      {/* Focused Station Display */}
      <div className="sd-panel rounded-2xl p-4 flex flex-col items-center text-center space-y-4">
        <StationAvatar name={station.name} favicon={station.favicon} size="xl" />
        <div className="space-y-1 max-w-full">
          <h2 className="font-display text-lg font-bold text-ink leading-snug break-words">
            {station.name}
          </h2>
          <p className="text-xs text-ink-secondary">
            {countryCodeToFlag(station.countrycode)}{' '}
            {[station.state, station.country].filter(Boolean).join(', ') || 'Global Radio'}
          </p>
        </div>

        <Waveform active={isPlaying} bars={10} size="md" />

        {trackLabel && (
          <div className="w-full rounded-xl border border-arc/30 bg-gradient-to-r from-arc/12 via-obsidian/70 to-violet-accent/12 px-3 py-2 flex items-center gap-2 text-left sd-fade-up">
            <Music2 className="h-3.5 w-3.5 shrink-0 text-arc-bright" />
            <div className="min-w-0 flex-1">
              <p className="text-[0.6rem] font-semibold uppercase tracking-[0.14em] text-arc-bright">
                Now Playing
              </p>
              <p className="text-xs font-medium text-ink break-words leading-snug">
                {nowPlaying?.title || trackLabel}
              </p>
              {nowPlaying?.artist && (
                <p className="text-[0.7rem] text-ink-secondary truncate">{nowPlaying.artist}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void copySongName()}
              aria-label="Copy song name"
              title="Copy song name"
              className="shrink-0 rounded-lg p-1.5 text-ink-muted hover:text-champagne hover:bg-elevated/60 transition cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="font-mono text-xs text-ink-muted">
          {isError ? error?.message : isPlaying ? formatDuration(elapsed) : status.toUpperCase()}
        </div>

        {/* Transport */}
        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => playerController.playPrevious()}
            aria-label="Previous"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
          >
            <SkipBack className="h-4 w-4" />
          </button>
          {isError ? (
            <button
              type="button"
              onClick={() => playerController.retry()}
              aria-label="Retry"
              className="sd-btn-primary h-11 w-11 inline-flex items-center justify-center rounded-full cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playerController.togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="sd-btn-primary h-11 w-11 inline-flex items-center justify-center rounded-full cursor-pointer"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>
          )}
          <button
            type="button"
            onClick={() => playerController.playNext()}
            aria-label="Next"
            className="h-9 w-9 inline-flex items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-center gap-2 pt-2 border-t border-hairline/70 w-full">
          <button
            type="button"
            onClick={() => {
              dispatch(toggleFavorite(station));
              dispatch(
                pushToast({
                  message: isFavorite ? 'Removed from favorites.' : 'Saved to favorites.',
                  tone: isFavorite ? 'info' : 'success',
                })
              );
            }}
            className={`p-2 rounded-xl transition cursor-pointer ${
              isFavorite ? 'text-rose-signal bg-rose-signal/12' : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
            }`}
            aria-label="Save station"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => dispatch(setAddToPlaylistStation(station))}
            className="p-2 rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
            aria-label="Add to playlist"
          >
            <ListPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void sharingController.shareStation(station)}
            className="p-2 rounded-xl text-ink-muted hover:text-arc-bright hover:bg-elevated/60 transition cursor-pointer"
            aria-label="Share station"
          >
            <Share2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void playerController.reportCurrentBroken()}
            className="p-2 rounded-xl text-ink-muted hover:text-amber-signal hover:bg-elevated/60 transition cursor-pointer"
            aria-label="Report stream issue"
          >
            <Flag className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Signal Specifications */}
      <div className="mt-4 rounded-2xl border border-hairline bg-graphite/45 p-3.5 space-y-2 text-xs">
        <p className="text-[0.68rem] uppercase tracking-[0.14em] text-ink-muted font-semibold">
          Stream Info
        </p>
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Language</span>
          <span className="text-ink-secondary truncate">
            {station.language ? capitalizeWords(station.language.split(',')[0]) : '—'}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className="text-ink-muted">Format</span>
          <span className="font-mono text-ink-secondary">
            {station.codec || 'Stream'} {station.bitrate ? `• ${station.bitrate} kbps` : ''}
          </span>
        </div>
        {station.frequency && (
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Verified Freq</span>
            <span className="inline-flex items-center gap-1 font-mono text-champagne">
              <Radio className="h-3 w-3" />
              {station.frequency}
            </span>
          </div>
        )}
      </div>

      {/* Queue Preview */}
      {queue.length > 1 && (
        <div className="mt-5 space-y-2">
          <p className="text-[0.68rem] uppercase tracking-[0.14em] text-ink-muted font-semibold px-1">
            Up Next ({queue.length})
          </p>
          <div className="space-y-1.5">
            {queue
              .filter((q) => q.stationuuid !== station.stationuuid)
              .slice(0, 6)
              .map((q) => (
                <button
                  key={q.stationuuid}
                  type="button"
                  onClick={() => void playerController.playStation(q, queue)}
                  className="w-full flex items-center gap-2.5 rounded-xl p-2 text-left hover:bg-elevated/50 transition cursor-pointer"
                >
                  <StationAvatar name={q.name} favicon={q.favicon} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-ink truncate">{q.name}</p>
                    <p className="text-[0.68rem] text-ink-muted truncate">
                      {countryCodeToFlag(q.countrycode)} {q.country || 'Global'}
                    </p>
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}
    </aside>
  );
}

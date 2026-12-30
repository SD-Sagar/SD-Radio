import {
  ChevronUp,
  Heart,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  PanelRightOpen,
  PanelRightClose,
  Music2,
} from 'lucide-react';
import { playerController } from '../../controllers/playerController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { toggleFavorite } from '../../redux/slices/librarySlice';
import { setExpandedMobile, togglePanelDesktop } from '../../redux/slices/playerSlice';
import { pushToast } from '../../redux/slices/uiSlice';
import { formatNowPlayingLabel } from '../../services/nowPlayingService';
import { countryCodeToFlag, formatDuration } from '../../utils/formatters';
import { Waveform } from '../common/Waveform';
import { StationAvatar } from '../station/StationAvatar';

export function MiniPlayerBar() {
  const dispatch = useAppDispatch();
  const station = useAppSelector((s) => s.player.currentStation);
  const status = useAppSelector((s) => s.player.status);
  const error = useAppSelector((s) => s.player.error);
  const elapsed = useAppSelector((s) => s.player.elapsedSeconds);
  const nowPlaying = useAppSelector((s) => s.player.nowPlaying);
  const volume = useAppSelector((s) => s.player.volume);
  const muted = useAppSelector((s) => s.player.muted);
  const panelOpen = useAppSelector((s) => s.player.isPanelOpenDesktop);
  const isFavorite = useAppSelector((s) =>
    station ? s.library.favorites.some((f) => f.stationuuid === station.stationuuid) : false
  );

  if (!station) return null;

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading' || status === 'buffering';
  const isError = status === 'error';
  const trackLabel = isPlaying ? formatNowPlayingLabel(nowPlaying) : null;

  const statusText = isError
    ? error?.message || 'Stream unavailable'
    : isLoading
    ? status === 'buffering'
      ? 'Buffering…'
      : 'Connecting…'
    : isPlaying
    ? `Live • ${formatDuration(elapsed)}`
    : status === 'paused'
    ? 'Paused'
    : 'Ready to play';

  return (
    <div
      role="region"
      aria-label="Audio player"
      className="fixed left-0 right-0 z-40 lg:bottom-0 border-t border-hairline-strong bg-obsidian/92 backdrop-blur-2xl shadow-[0_-10px_32px_-16px_rgba(5,8,20,0.85)]"
      style={{
        bottom: 'calc(var(--mobile-nav-h) + var(--safe-bottom))',
      }}
    >
      {/* Override bottom on desktop via responsive wrapper */}
      <style>{`@media (min-width: 1024px) { [aria-label="Audio player"] { bottom: 0 !important; padding-bottom: var(--safe-bottom); } }`}</style>

      {/* Subtle animated top signal bar */}
      <div className="h-[2px] w-full overflow-hidden bg-slate-surface/70">
        <div
          className={`h-full transition-all duration-300 ${
            isError
              ? 'w-full bg-rose-signal/75'
              : isPlaying
              ? 'w-full bg-gradient-to-r from-arc via-violet-accent to-arc-bright'
              : isLoading
              ? 'w-2/3 bg-arc/70 animate-pulse'
              : 'w-0'
          }`}
        />
      </div>

      <div className="flex items-center justify-between gap-2 sm:gap-4 px-2.5 sm:px-4 h-[var(--mini-player-h)] max-w-[1920px] mx-auto">
        {/* Left: Station info (tap to expand on mobile/tablet) */}
        <button
          type="button"
          onClick={() => dispatch(setExpandedMobile(true))}
          className="flex items-center gap-2.5 min-w-0 flex-1 lg:flex-initial lg:w-[20rem] xl:w-[22rem] text-left cursor-pointer group"
          aria-label="Open full player"
        >
          <StationAvatar name={station.name} favicon={station.favicon} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="truncate font-display text-[0.86rem] sm:text-sm font-semibold text-ink">
                {station.name}
              </span>
              {isPlaying && (
                <Waveform active bars={3} size="xs" className="hidden sm:inline-flex shrink-0" />
              )}
            </div>
            <p
              className={`truncate text-[0.7rem] sm:text-xs flex items-center gap-1 min-w-0 ${
                isError
                  ? 'text-rose-signal'
                  : trackLabel
                  ? 'text-champagne'
                  : isPlaying
                  ? 'text-arc-bright'
                  : 'text-ink-muted'
              }`}
              title={trackLabel || statusText}
            >
              {trackLabel ? (
                <>
                  <Music2 className="h-3 w-3 shrink-0 text-arc-bright" />
                  <span className="truncate">{trackLabel}</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true" className="shrink-0">
                    {countryCodeToFlag(station.countrycode)}
                  </span>
                  <span className="truncate">{statusText}</span>
                </>
              )}
            </p>
          </div>
          <ChevronUp className="h-4 w-4 text-ink-muted shrink-0 lg:hidden group-hover:text-ink" />
        </button>

        {/* Center: Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => playerController.playPrevious()}
            aria-label="Previous station"
            className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            <SkipBack className="h-4 w-4" />
          </button>

          {isError ? (
            <button
              type="button"
              onClick={() => playerController.retry()}
              aria-label="Retry stream"
              className="sd-btn-primary inline-flex h-10 w-10 items-center justify-center rounded-full cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => playerController.togglePlayPause()}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="sd-btn-primary inline-flex h-10 w-10 items-center justify-center rounded-full cursor-pointer"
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
            aria-label="Next station"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        {/* Right: Favorite, Volume, Panel Toggle (desktop) */}
        <div className="hidden md:flex items-center justify-end gap-2 lg:w-[20rem] xl:w-[22rem] shrink-0">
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
            aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer ${
              isFavorite
                ? 'text-rose-signal bg-rose-signal/12'
                : 'text-ink-muted hover:text-ink hover:bg-elevated/60'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => playerController.toggleMute()}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => playerController.setVolume(parseFloat(e.target.value))}
            aria-label="Volume"
            className="sd-slider w-20 lg:w-24"
          />

          <button
            type="button"
            onClick={() => dispatch(togglePanelDesktop())}
            aria-label={panelOpen ? 'Hide receiver panel' : 'Show receiver panel'}
            className="hidden xl:inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            {panelOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRightOpen className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

import {
  ChevronDown,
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
  Volume2,
  VolumeX,
  Flag,
  Music2,
  Copy,
} from 'lucide-react';
import { playerController } from '../../controllers/playerController';
import { sharingController } from '../../controllers/sharingController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { toggleFavorite } from '../../redux/slices/librarySlice';
import { setExpandedMobile } from '../../redux/slices/playerSlice';
import { pushToast, setAddToPlaylistStation } from '../../redux/slices/uiSlice';
import { formatNowPlayingLabel } from '../../services/nowPlayingService';
import { capitalizeWords, countryCodeToFlag, formatDuration } from '../../utils/formatters';
import { Waveform } from '../common/Waveform';
import { StationAvatar } from '../station/StationAvatar';

export function ExpandedPlayerSheet() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector((s) => s.player.isExpandedMobile);
  const station = useAppSelector((s) => s.player.currentStation);
  const status = useAppSelector((s) => s.player.status);
  const error = useAppSelector((s) => s.player.error);
  const elapsed = useAppSelector((s) => s.player.elapsedSeconds);
  const nowPlaying = useAppSelector((s) => s.player.nowPlaying);
  const volume = useAppSelector((s) => s.player.volume);
  const muted = useAppSelector((s) => s.player.muted);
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
    <div
      className="fixed inset-0 z-50 flex flex-col bg-void/96 backdrop-blur-3xl sd-safe-top sd-safe-bottom overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Expanded radio player"
    >
      {/* Ambient aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_22%,rgba(96,165,250,0.18),transparent_52%),radial-gradient(circle_at_80%_75%,rgba(157,134,247,0.14),transparent_45%)]"
      />

      <div className="relative flex flex-col flex-1 justify-between max-w-md w-full mx-auto px-5 py-4 min-h-full">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => dispatch(setExpandedMobile(false))}
            aria-label="Close expanded player"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
          >
            <ChevronDown className="h-5 w-5" />
          </button>
          <div className="text-center min-w-0">
            <p className="text-[0.68rem] uppercase tracking-[0.18em] text-ink-muted">
              Now Tuning
            </p>
            <p className="text-xs font-medium text-ink-secondary truncate">
              {countryCodeToFlag(station.countrycode)} {station.country || 'Global'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void sharingController.shareStation(station)}
            aria-label="Share station"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-arc-bright cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>

        {/* Center Artwork + Waveform */}
        <div className="flex flex-col items-center text-center my-6 space-y-5">
          <div className="relative">
            {isPlaying && (
              <span
                aria-hidden="true"
                className="sd-pulse-ring absolute -inset-3 rounded-[2rem] border border-arc/40"
              />
            )}
            <StationAvatar
              name={station.name}
              favicon={station.favicon}
              size="xl"
              className="sd-glow-arc"
            />
          </div>

          <div className="space-y-1.5 max-w-full px-1">
            <h2 className="font-display text-2xl font-bold tracking-tight text-ink break-words">
              {station.name}
            </h2>
            <p className="text-sm text-ink-secondary">
              {[station.state, station.country].filter(Boolean).join(', ') || 'Internet Radio'}
            </p>
          </div>

          {trackLabel && (
            <div className="w-full rounded-2xl border border-arc/30 bg-gradient-to-r from-arc/12 via-graphite/75 to-violet-accent/12 px-3.5 py-2.5 flex items-center gap-2.5 text-left sd-fade-up">
              <Music2 className="h-4 w-4 shrink-0 text-arc-bright" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.62rem] font-semibold uppercase tracking-[0.14em] text-arc-bright">
                  Now Playing
                </p>
                <p className="text-sm font-medium text-ink truncate">
                  {nowPlaying?.title || trackLabel}
                </p>
                {nowPlaying?.artist && (
                  <p className="text-xs text-ink-secondary truncate">{nowPlaying.artist}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void copySongName()}
                aria-label="Copy song name"
                className="shrink-0 rounded-xl p-2 text-ink-muted hover:text-champagne hover:bg-elevated/60 transition cursor-pointer"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="space-y-1.5 max-w-full px-1">
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1 text-xs">
              {station.language && (
                <span className="rounded-full border border-hairline bg-graphite/80 px-2.5 py-0.5 text-ink-secondary">
                  {capitalizeWords(station.language.split(',')[0])}
                </span>
              )}
              {station.frequency && (
                <span className="inline-flex items-center gap-1 rounded-full border border-champagne/35 bg-champagne/10 px-2.5 py-0.5 font-mono text-champagne">
                  <Radio className="h-3 w-3" />
                  {station.frequency}
                </span>
              )}
              {station.bitrate > 0 && (
                <span className="rounded-full border border-hairline bg-graphite/80 px-2.5 py-0.5 font-mono text-ink-muted">
                  {station.codec || 'STREAM'} • {station.bitrate}k
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 w-full">
            <Waveform active={isPlaying} bars={12} size="lg" />
            <p
              className={`font-mono text-xs ${
                isError ? 'text-rose-signal' : isPlaying ? 'text-arc-bright' : 'text-ink-muted'
              }`}
            >
              {isError
                ? error?.message || 'Stream failed to load'
                : isLoading
                ? status === 'buffering'
                  ? 'BUFFERING STREAM…'
                  : 'CONNECTING…'
                : isPlaying
                ? `LIVE • ${formatDuration(elapsed)}`
                : status === 'paused'
                ? 'PAUSED'
                : 'READY'}
            </p>
            {isError && error?.detail && (
              <p className="text-xs text-ink-muted max-w-xs">{error.detail}</p>
            )}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="space-y-6 pb-2">
          {/* Primary transport */}
          <div className="flex items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => playerController.playPrevious()}
              aria-label="Previous station"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
            >
              <SkipBack className="h-5 w-5" />
            </button>

            {isError ? (
              <button
                type="button"
                onClick={() => playerController.retry()}
                aria-label="Retry stream"
                className="sd-btn-primary inline-flex h-16 w-16 items-center justify-center rounded-full cursor-pointer"
              >
                <RotateCcw className="h-6 w-6" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => playerController.togglePlayPause()}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="sd-btn-primary inline-flex h-16 w-16 items-center justify-center rounded-full cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="h-6 w-6 fill-current ml-1" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => playerController.playNext()}
              aria-label="Next station"
              className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
            >
              <SkipForward className="h-5 w-5" />
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3 px-2">
            <button
              type="button"
              onClick={() => playerController.toggleMute()}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="text-ink-secondary hover:text-ink p-1 cursor-pointer"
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
              className="sd-slider flex-1"
            />
          </div>

          {/* Utility row */}
          <div className="flex items-center justify-around border-t border-hairline pt-4">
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
              className="flex flex-col items-center gap-1 text-[0.7rem] text-ink-secondary hover:text-ink cursor-pointer"
            >
              <Heart className={`h-5 w-5 ${isFavorite ? 'fill-rose-signal text-rose-signal' : ''}`} />
              <span>{isFavorite ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => dispatch(setAddToPlaylistStation(station))}
              className="flex flex-col items-center gap-1 text-[0.7rem] text-ink-secondary hover:text-ink cursor-pointer"
            >
              <ListPlus className="h-5 w-5" />
              <span>Playlist</span>
            </button>

            <button
              type="button"
              onClick={() => void playerController.reportCurrentBroken()}
              className="flex flex-col items-center gap-1 text-[0.7rem] text-ink-secondary hover:text-amber-signal cursor-pointer"
            >
              <Flag className="h-5 w-5" />
              <span>Report</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

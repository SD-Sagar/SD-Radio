import type { RadioStation } from '../models/stationModel';
import type { NowPlayingInfo } from './nowPlayingService';
import { sanitizeImageUrl } from '../utils/formatters';

interface MediaSessionHandlers {
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onStop: () => void;
}

export const mediaSessionService = {
  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'mediaSession' in navigator;
  },

  updateMetadata(station: RadioStation | null, nowPlaying?: NowPlayingInfo | null): void {
    if (!this.isSupported()) return;
    if (!station) {
      navigator.mediaSession.metadata = null;
      return;
    }

    const subtitleParts = [
      station.state || station.country || 'World Radio',
      station.frequency || (station.bitrate ? `${station.bitrate} kbps` : ''),
    ].filter(Boolean);

    const hasSong = Boolean(nowPlaying && (nowPlaying.title || nowPlaying.raw));
    const displayTitle = hasSong
      ? nowPlaying!.title || nowPlaying!.raw || station.name
      : station.name;
    const displayArtist = hasSong
      ? [nowPlaying!.artist, station.name].filter(Boolean).join(' • ')
      : subtitleParts.join(' • ') || 'SD-Radio';

    const icon = sanitizeImageUrl(station.favicon);
    const artwork: MediaImage[] = icon
      ? [
          { src: icon, sizes: '192x192' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ]
      : [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ];

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: displayTitle,
        artist: displayArtist,
        album: hasSong ? `${station.name} • SD-Radio` : 'SD-Radio — Tune Into The World',
        artwork,
      });
    } catch {
      // Some browsers reject artwork URLs; fail gracefully
    }
  },

  setPlaybackState(state: 'none' | 'paused' | 'playing'): void {
    if (!this.isSupported()) return;
    try {
      navigator.mediaSession.playbackState = state;
    } catch {
      // Ignore
    }
  },

  bindHandlers(handlers: MediaSessionHandlers): void {
    if (!this.isSupported()) return;
    const actions: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      ['play', handlers.onPlay],
      ['pause', handlers.onPause],
      ['nexttrack', handlers.onNext],
      ['previoustrack', handlers.onPrevious],
      ['stop', handlers.onStop],
    ];
    for (const [action, handler] of actions) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser
      }
    }
  },
};

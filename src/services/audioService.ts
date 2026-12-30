import {
  getStationStreamUrl,
  type RadioStation,
  type StreamErrorInfo,
  type StreamStatus,
} from '../models/stationModel';
import { isMixedContentUrl } from '../utils/formatters';

export interface AudioCallbacks {
  onStatusChange?: (status: StreamStatus) => void;
  onError?: (error: StreamErrorInfo) => void;
  onDurationTick?: (elapsedSeconds: number) => void;
}

/**
 * Persistent singleton HTML5 Audio engine.
 * Survives React route changes, modal transitions, and component rerenders.
 * Guarantees only one audio stream plays at a time.
 */
class SDRadioAudioEngine {
  private audio: HTMLAudioElement | null = null;
  private callbacks: AudioCallbacks = {};
  private currentStation: RadioStation | null = null;
  private currentUrl = '';
  private attemptedHttpsUpgrade = false;
  private attemptedProxyFallback = false;
  private status: StreamStatus = 'idle';
  private elapsedSeconds = 0;
  private tickTimer: number | null = null;
  private volume = 0.8;
  private muted = false;
  private listenersAttached = false;
  private playRequestToken = 0;

  private ensureAudio(): HTMLAudioElement {
    if (!this.audio) {
      this.audio = new Audio();
      this.audio.preload = 'none';
      this.audio.volume = this.volume;
      this.audio.muted = this.muted;
      this.audio.setAttribute('playsinline', 'true');
      this.audio.setAttribute('data-sd-radio-engine', 'true');
    }
    if (!this.listenersAttached) {
      this.attachListeners(this.audio);
      this.listenersAttached = true;
    }
    return this.audio;
  }

  private attachListeners(audio: HTMLAudioElement): void {
    audio.addEventListener('loadstart', () => {
      if (this.currentUrl) {
        this.setStatus('loading');
      }
    });

    audio.addEventListener('waiting', () => {
      if (this.status === 'playing' || this.status === 'loading') {
        this.setStatus('buffering');
      }
    });

    audio.addEventListener('playing', () => {
      this.setStatus('playing');
      this.startTimer();
    });

    audio.addEventListener('canplay', () => {
      if (this.status === 'buffering') {
        this.setStatus('playing');
      }
    });

    audio.addEventListener('pause', () => {
      this.stopTimer();
      if (this.status !== 'error' && this.status !== 'idle' && this.status !== 'loading') {
        this.setStatus('paused');
      }
    });

    audio.addEventListener('ended', () => {
      this.stopTimer();
      this.setStatus('error');
      this.callbacks.onError?.({
        code: 'network',
        message: 'Stream ended unexpectedly. Tap retry to reconnect.',
      });
    });

    audio.addEventListener('stalled', () => {
      if (this.status === 'playing') {
        this.setStatus('buffering');
      }
    });

    audio.addEventListener('error', () => {
      this.stopTimer();
      if (!this.currentUrl) return;
      const err = this.classifyError(audio.error, this.currentUrl);
      this.setStatus('error');
      this.callbacks.onError?.(err);
    });
  }

  private classifyError(mediaError: MediaError | null, url: string): StreamErrorInfo {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return {
        code: 'offline',
        message: 'You are offline. Reconnect to the internet to stream live radio.',
      };
    }
    if (this.attemptedHttpsUpgrade || isMixedContentUrl(url)) {
      return {
        code: 'mixed-content',
        message: 'This station is HTTP-only and does not support HTTPS playback.',
        detail: 'Auto-upgrade to HTTPS was attempted, but this broadcaster only serves insecure HTTP.',
      };
    }
    if (!mediaError) {
      return {
        code: 'dead-url',
        message: 'Unable to reach this station stream. It may be offline or unavailable.',
      };
    }
    switch (mediaError.code) {
      case MediaError.MEDIA_ERR_NETWORK:
        return {
          code: 'network',
          message: 'Network error while connecting to the stream.',
          detail: 'Check your connection or retry in a moment.',
        };
      case MediaError.MEDIA_ERR_DECODE:
        return {
          code: 'decode',
          message: 'Audio stream could not be decoded by your browser.',
        };
      case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
        return {
          code: 'unsupported',
          message: 'Stream format is unsupported or the broadcast URL is currently offline.',
        };
      default:
        return {
          code: 'unknown',
          message: 'Playback interrupted. Please retry or try another station.',
        };
    }
  }

  private setStatus(next: StreamStatus): void {
    this.status = next;
    this.callbacks.onStatusChange?.(next);
  }

  private startTimer(): void {
    if (this.tickTimer !== null) return;
    this.tickTimer = window.setInterval(() => {
      if (this.status === 'playing') {
        this.elapsedSeconds += 1;
        this.callbacks.onDurationTick?.(this.elapsedSeconds);
      }
    }, 1000);
  }

  private stopTimer(): void {
    if (this.tickTimer !== null) {
      window.clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  setCallbacks(callbacks: AudioCallbacks): void {
    this.callbacks = callbacks;
  }

  async playStation(station: RadioStation): Promise<void> {
    const token = ++this.playRequestToken;
    const streamUrl = getStationStreamUrl(station);

    if (!streamUrl) {
      this.setStatus('error');
      this.callbacks.onError?.({
        code: 'dead-url',
        message: 'This station does not have a playable stream URL.',
      });
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.setStatus('error');
      this.callbacks.onError?.({
        code: 'offline',
        message: 'You are currently offline. Live streaming requires an active connection.',
      });
      return;
    }

    let playbackUrl = streamUrl;
    this.attemptedHttpsUpgrade = false;
    this.attemptedProxyFallback = false;

    const proxyBase = (import.meta.env.VITE_STREAM_PROXY_URL as string | undefined)?.trim().replace(/\/+$/, '');

    if (isMixedContentUrl(streamUrl)) {
      // Auto-upgrade http:// -> https:// first; if that fails and a Cloudflare
      // Worker proxy URL is configured, we fall back to the proxy automatically.
      playbackUrl = streamUrl.replace(/^http:\/\//i, 'https://');
      this.attemptedHttpsUpgrade = true;
    }

    const audio = this.ensureAudio();
    const isNewStation = this.currentStation?.stationuuid !== station.stationuuid;

    this.currentStation = station;
    this.currentUrl = playbackUrl;

    if (isNewStation) {
      this.elapsedSeconds = 0;
      this.callbacks.onDurationTick?.(0);
    }

    this.stopTimer();
    this.setStatus('loading');

    const tryPlayUrl = async (urlToPlay: string): Promise<void> => {
      audio.pause();
      audio.src = urlToPlay;
      audio.load();
      await audio.play();
    };

    try {
      await tryPlayUrl(playbackUrl);
      if (token !== this.playRequestToken) return;
      this.setStatus('playing');
      this.startTimer();
    } catch (err) {
      if (token !== this.playRequestToken) return;
      const errorName = (err as Error)?.name;
      if (errorName === 'AbortError') {
        return;
      }
      if (errorName === 'NotAllowedError') {
        this.setStatus('paused');
        this.callbacks.onError?.({
          code: 'unknown',
          message: 'Autoplay was blocked by your browser. Tap Play to start listening.',
        });
        return;
      }

      // If HTTPS auto-upgrade failed and user configured a Cloudflare Worker proxy,
      // transparently retry through the streaming proxy!
      if (this.attemptedHttpsUpgrade && proxyBase && !this.attemptedProxyFallback) {
        this.attemptedProxyFallback = true;
        const proxiedUrl = `${proxyBase}/?url=${encodeURIComponent(streamUrl)}`;
        this.currentUrl = proxiedUrl;
        try {
          await tryPlayUrl(proxiedUrl);
          if (token !== this.playRequestToken) return;
          this.setStatus('playing');
          this.startTimer();
          return;
        } catch {
          if (token !== this.playRequestToken) return;
        }
      }

      const classified = this.classifyError(audio.error, this.currentUrl);
      this.setStatus('error');
      this.callbacks.onError?.(classified);
    }
  }

  async resume(): Promise<void> {
    if (!this.currentStation) return;
    if (this.status === 'error' || !this.audio?.src) {
      await this.playStation(this.currentStation);
      return;
    }
    const audio = this.ensureAudio();
    try {
      this.setStatus('loading');
      // For live radio, reload stream to avoid stale buffer
      audio.load();
      await audio.play();
      this.setStatus('playing');
      this.startTimer();
    } catch {
      await this.playStation(this.currentStation);
    }
  }

  pause(): void {
    this.playRequestToken++;
    this.stopTimer();
    if (this.audio) {
      this.audio.pause();
    }
    if (this.currentStation) {
      this.setStatus('paused');
    }
  }

  stop(): void {
    this.playRequestToken++;
    this.stopTimer();
    this.elapsedSeconds = 0;
    this.currentUrl = '';
    this.currentStation = null;
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.setStatus('idle');
    this.callbacks.onDurationTick?.(0);
  }

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    this.volume = clamped;
    if (this.audio) {
      this.audio.volume = clamped;
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.audio) {
      this.audio.muted = muted;
    }
  }

  getStatus(): StreamStatus {
    return this.status;
  }

  getElapsed(): number {
    return this.elapsedSeconds;
  }
}

export const audioEngine = new SDRadioAudioEngine();

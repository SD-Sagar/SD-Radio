import { store } from '../app/store/store';
import type { RadioStation } from '../models/stationModel';
import { recordRecent } from '../redux/slices/librarySlice';
import {
  clearPlayer,
  setCurrentStation,
  setElapsedSeconds,
  setMuted,
  setStreamError,
  setStreamStatus,
  setVolume,
} from '../redux/slices/playerSlice';
import { updatePreferences } from '../redux/slices/preferencesSlice';
import { pushToast } from '../redux/slices/uiSlice';
import { audioEngine } from '../services/audioService';
import { mediaSessionService } from '../services/mediaSessionService';
import { radioBrowserService } from '../services/radioBrowserService';
import { storageService } from '../services/storageService';

export const playerController = {
  async playStation(station: RadioStation, queue?: RadioStation[]): Promise<void> {
    const state = store.getState();
    const isSame = state.player.currentStation?.stationuuid === station.stationuuid;

    if (isSame && state.player.status === 'playing') {
      this.pause();
      return;
    }

    store.dispatch(setCurrentStation({ station, queue }));
    store.dispatch(recordRecent(station));
    store.dispatch(updatePreferences({ lastStationUuid: station.stationuuid }));
    storageService.saveLastStation(station);

    mediaSessionService.updateMetadata(station);
    mediaSessionService.setPlaybackState('playing');

    void radioBrowserService.registerClick(station.stationuuid);
    await audioEngine.playStation(station);
  },

  togglePlayPause(): void {
    const state = store.getState().player;
    if (!state.currentStation) return;
    if (state.status === 'playing' || state.status === 'loading' || state.status === 'buffering') {
      this.pause();
    } else {
      void this.resume();
    }
  },

  async resume(): Promise<void> {
    const station = store.getState().player.currentStation;
    if (!station) return;
    mediaSessionService.updateMetadata(station);
    mediaSessionService.setPlaybackState('playing');
    await audioEngine.resume();
  },

  pause(): void {
    audioEngine.pause();
    mediaSessionService.setPlaybackState('paused');
  },

  stop(): void {
    audioEngine.stop();
    mediaSessionService.updateMetadata(null);
    mediaSessionService.setPlaybackState('none');
    store.dispatch(clearPlayer());
  },

  retry(): void {
    const station = store.getState().player.currentStation;
    if (!station) return;
    store.dispatch(setStreamError(null));
    void audioEngine.playStation(station);
  },

  playNext(): void {
    const { queue, queueIndex } = store.getState().player;
    if (queue.length === 0) return;
    const nextIdx = (queueIndex + 1) % queue.length;
    const nextStation = queue[nextIdx];
    if (nextStation) {
      void this.playStation(nextStation, queue);
    }
  },

  playPrevious(): void {
    const { queue, queueIndex } = store.getState().player;
    if (queue.length === 0) return;
    const prevIdx = (queueIndex - 1 + queue.length) % queue.length;
    const prevStation = queue[prevIdx];
    if (prevStation) {
      void this.playStation(prevStation, queue);
    }
  },

  setVolume(volume: number): void {
    const clamped = Math.max(0, Math.min(1, volume));
    audioEngine.setVolume(clamped);
    audioEngine.setMuted(clamped === 0 ? true : false);
    store.dispatch(setVolume(clamped));
    store.dispatch(updatePreferences({ volume: clamped, muted: clamped === 0 }));
  },

  toggleMute(): void {
    const nextMuted = !store.getState().player.muted;
    audioEngine.setMuted(nextMuted);
    store.dispatch(setMuted(nextMuted));
    store.dispatch(updatePreferences({ muted: nextMuted }));
  },

  async reportCurrentBroken(): Promise<void> {
    const station = store.getState().player.currentStation;
    if (!station) return;
    const ok = await radioBrowserService.reportBroken(station.stationuuid);
    store.dispatch(
      pushToast({
        message: ok
          ? 'Thanks — reported stream status check to the directory.'
          : 'Could not reach the directory right now.',
        tone: ok ? 'success' : 'warning',
      })
    );
  },

  bindEngine(): void {
    audioEngine.setCallbacks({
      onStatusChange: (status) => {
        store.dispatch(setStreamStatus(status));
        if (status === 'playing') {
          mediaSessionService.setPlaybackState('playing');
        } else if (status === 'paused') {
          mediaSessionService.setPlaybackState('paused');
        } else if (status === 'idle') {
          mediaSessionService.setPlaybackState('none');
        }
      },
      onError: (err) => {
        store.dispatch(setStreamError(err));
        mediaSessionService.setPlaybackState('paused');
      },
      onDurationTick: (elapsed) => {
        store.dispatch(setElapsedSeconds(elapsed));
      },
    });

    mediaSessionService.bindHandlers({
      onPlay: () => void this.resume(),
      onPause: () => this.pause(),
      onNext: () => this.playNext(),
      onPrevious: () => this.playPrevious(),
      onStop: () => this.stop(),
    });
  },
};

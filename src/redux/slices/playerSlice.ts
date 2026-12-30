import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RadioStation, StreamErrorInfo, StreamStatus } from '../../models/stationModel';
import type { NowPlayingInfo } from '../../services/nowPlayingService';

export interface PlayerState {
  currentStation: RadioStation | null;
  queue: RadioStation[];
  queueIndex: number;
  status: StreamStatus;
  error: StreamErrorInfo | null;
  elapsedSeconds: number;
  nowPlaying: NowPlayingInfo | null;
  volume: number;
  muted: boolean;
  isExpandedMobile: boolean;
  isPanelOpenDesktop: boolean;
}

const initialState: PlayerState = {
  currentStation: null,
  queue: [],
  queueIndex: -1,
  status: 'idle',
  error: null,
  elapsedSeconds: 0,
  nowPlaying: null,
  volume: 0.8,
  muted: false,
  isExpandedMobile: false,
  isPanelOpenDesktop: true,
};

const playerSlice = createSlice({
  name: 'player',
  initialState,
  reducers: {
    setCurrentStation(
      state,
      action: PayloadAction<{ station: RadioStation; queue?: RadioStation[] }>
    ) {
      const { station, queue } = action.payload;
      const isNewStation = state.currentStation?.stationuuid !== station.stationuuid;
      state.currentStation = station;
      state.error = null;
      if (isNewStation) {
        state.elapsedSeconds = 0;
        state.nowPlaying = null;
      }
      if (queue && queue.length > 0) {
        state.queue = queue;
        const idx = queue.findIndex((s) => s.stationuuid === station.stationuuid);
        state.queueIndex = idx >= 0 ? idx : 0;
      } else {
        const existingIdx = state.queue.findIndex((s) => s.stationuuid === station.stationuuid);
        if (existingIdx >= 0) {
          state.queueIndex = existingIdx;
        } else {
          state.queue = [station, ...state.queue.slice(0, 49)];
          state.queueIndex = 0;
        }
      }
    },
    hydrateLastStation(state, action: PayloadAction<RadioStation | null>) {
      if (!state.currentStation && action.payload) {
        state.currentStation = action.payload;
        state.queue = [action.payload];
        state.queueIndex = 0;
        state.status = 'idle';
      }
    },
    setStreamStatus(state, action: PayloadAction<StreamStatus>) {
      state.status = action.payload;
      if (action.payload === 'playing' || action.payload === 'loading') {
        state.error = null;
      }
    },
    setStreamError(state, action: PayloadAction<StreamErrorInfo | null>) {
      state.error = action.payload;
      if (action.payload) {
        state.status = 'error';
      }
    },
    setElapsedSeconds(state, action: PayloadAction<number>) {
      state.elapsedSeconds = action.payload;
    },
    setNowPlaying(state, action: PayloadAction<NowPlayingInfo | null>) {
      if (
        action.payload &&
        state.currentStation?.stationuuid !== action.payload.stationUuid
      ) {
        return;
      }
      state.nowPlaying = action.payload;
    },
    setVolume(state, action: PayloadAction<number>) {
      state.volume = Math.max(0, Math.min(1, action.payload));
      if (state.volume > 0 && state.muted) {
        state.muted = false;
      }
    },
    setMuted(state, action: PayloadAction<boolean>) {
      state.muted = action.payload;
    },
    toggleMuted(state) {
      state.muted = !state.muted;
    },
    setExpandedMobile(state, action: PayloadAction<boolean>) {
      state.isExpandedMobile = action.payload;
    },
    setPanelOpenDesktop(state, action: PayloadAction<boolean>) {
      state.isPanelOpenDesktop = action.payload;
    },
    togglePanelDesktop(state) {
      state.isPanelOpenDesktop = !state.isPanelOpenDesktop;
    },
    clearPlayer(state) {
      state.currentStation = null;
      state.status = 'idle';
      state.error = null;
      state.elapsedSeconds = 0;
      state.nowPlaying = null;
      state.isExpandedMobile = false;
    },
  },
});

export const {
  setCurrentStation,
  hydrateLastStation,
  setStreamStatus,
  setStreamError,
  setElapsedSeconds,
  setNowPlaying,
  setVolume,
  setMuted,
  toggleMuted,
  setExpandedMobile,
  setPanelOpenDesktop,
  togglePanelDesktop,
  clearPlayer,
} = playerSlice.actions;

export default playerSlice.reducer;

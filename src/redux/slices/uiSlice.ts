import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RadioStation } from '../../models/stationModel';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface UIState {
  toasts: ToastItem[];
  isOnline: boolean;
  sidebarCollapsed: boolean;
  sharedStationPreview: RadioStation | null;
  sharedCollectionPreview: { title: string; stations: RadioStation[] } | null;
  addToPlaylistStation: RadioStation | null;
}

const initialState: UIState = {
  toasts: [],
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  sidebarCollapsed: false,
  sharedStationPreview: null,
  sharedCollectionPreview: null,
  addToPlaylistStation: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    pushToast(
      state,
      action: PayloadAction<{ message: string; tone?: ToastItem['tone'] }>
    ) {
      const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      state.toasts.push({
        id,
        message: action.payload.message,
        tone: action.payload.tone ?? 'info',
      });
      if (state.toasts.length > 4) {
        state.toasts.shift();
      }
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    setOnlineStatus(state, action: PayloadAction<boolean>) {
      state.isOnline = action.payload;
    },
    toggleSidebarCollapsed(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSharedStationPreview(state, action: PayloadAction<RadioStation | null>) {
      state.sharedStationPreview = action.payload;
    },
    setSharedCollectionPreview(
      state,
      action: PayloadAction<{ title: string; stations: RadioStation[] } | null>
    ) {
      state.sharedCollectionPreview = action.payload;
    },
    setAddToPlaylistStation(state, action: PayloadAction<RadioStation | null>) {
      state.addToPlaylistStation = action.payload;
    },
  },
});

export const {
  pushToast,
  dismissToast,
  setOnlineStatus,
  toggleSidebarCollapsed,
  setSharedStationPreview,
  setSharedCollectionPreview,
  setAddToPlaylistStation,
} = uiSlice.actions;

export default uiSlice.reducer;

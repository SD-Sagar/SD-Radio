import { configureStore } from '@reduxjs/toolkit';
import playerReducer from '../../redux/slices/playerSlice';
import libraryReducer from '../../redux/slices/librarySlice';
import preferencesReducer from '../../redux/slices/preferencesSlice';
import uiReducer from '../../redux/slices/uiSlice';
import { storageService } from '../../services/storageService';

export const store = configureStore({
  reducer: {
    player: playerReducer,
    library: libraryReducer,
    preferences: preferencesReducer,
    ui: uiReducer,
  },
});

// Persist library & preferences changes outside render cycles
let prevFavorites = store.getState().library.favorites;
let prevPlaylists = store.getState().library.playlists;
let prevRecent = store.getState().library.recent;
let prevPrefs = store.getState().preferences;

store.subscribe(() => {
  const state = store.getState();

  if (state.library.hydrated) {
    if (state.library.favorites !== prevFavorites) {
      prevFavorites = state.library.favorites;
      void storageService.saveFavorites(prevFavorites);
    }
    if (state.library.playlists !== prevPlaylists) {
      prevPlaylists = state.library.playlists;
      void storageService.savePlaylists(prevPlaylists);
    }
    if (state.library.recent !== prevRecent) {
      prevRecent = state.library.recent;
      void storageService.saveRecent(prevRecent);
    }
  }

  if (state.preferences !== prevPrefs) {
    prevPrefs = state.preferences;
    storageService.savePreferences(prevPrefs);
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

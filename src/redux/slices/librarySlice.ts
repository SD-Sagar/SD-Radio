import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { createPlaylist, type Playlist, type RecentStationEntry } from '../../models/playlistModel';
import type { RadioStation } from '../../models/stationModel';

export interface LibraryState {
  hydrated: boolean;
  favorites: RadioStation[];
  playlists: Playlist[];
  recent: RecentStationEntry[];
}

const initialState: LibraryState = {
  hydrated: false,
  favorites: [],
  playlists: [],
  recent: [],
};

const librarySlice = createSlice({
  name: 'library',
  initialState,
  reducers: {
    hydrateLibrary(
      state,
      action: PayloadAction<{
        favorites: RadioStation[];
        playlists: Playlist[];
        recent: RecentStationEntry[];
      }>
    ) {
      state.favorites = action.payload.favorites;
      state.playlists = action.payload.playlists;
      state.recent = action.payload.recent;
      state.hydrated = true;
    },
    toggleFavorite(state, action: PayloadAction<RadioStation>) {
      const station = action.payload;
      const idx = state.favorites.findIndex((s) => s.stationuuid === station.stationuuid);
      if (idx >= 0) {
        state.favorites.splice(idx, 1);
      } else {
        state.favorites.unshift(station);
      }
    },
    addFavorite(state, action: PayloadAction<RadioStation>) {
      const station = action.payload;
      if (!state.favorites.some((s) => s.stationuuid === station.stationuuid)) {
        state.favorites.unshift(station);
      }
    },
    addManyFavorites(state, action: PayloadAction<RadioStation[]>) {
      const existing = new Set(state.favorites.map((s) => s.stationuuid));
      for (const station of action.payload) {
        if (!existing.has(station.stationuuid)) {
          state.favorites.unshift(station);
          existing.add(station.stationuuid);
        }
      }
    },
    removeFavorite(state, action: PayloadAction<string>) {
      state.favorites = state.favorites.filter((s) => s.stationuuid !== action.payload);
    },
    reorderFavorites(state, action: PayloadAction<{ fromIndex: number; toIndex: number }>) {
      const { fromIndex, toIndex } = action.payload;
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= state.favorites.length ||
        toIndex >= state.favorites.length
      ) {
        return;
      }
      const [moved] = state.favorites.splice(fromIndex, 1);
      state.favorites.splice(toIndex, 0, moved);
    },
    recordRecent(state, action: PayloadAction<RadioStation>) {
      const station = action.payload;
      state.recent = [
        { station, playedAt: Date.now() },
        ...state.recent.filter((entry) => entry.station.stationuuid !== station.stationuuid),
      ].slice(0, 36);
    },
    clearRecent(state) {
      state.recent = [];
    },
    addPlaylist(state, action: PayloadAction<{ name: string; description?: string; stationIds?: string[] }>) {
      const playlist = createPlaylist(action.payload.name, action.payload.description);
      if (action.payload.stationIds) {
        playlist.stationIds = [...new Set(action.payload.stationIds)];
      }
      state.playlists.unshift(playlist);
    },
    renamePlaylist(state, action: PayloadAction<{ id: string; name: string }>) {
      const pl = state.playlists.find((p) => p.id === action.payload.id);
      if (pl) {
        pl.name = action.payload.name.trim() || pl.name;
        pl.updatedAt = Date.now();
      }
    },
    deletePlaylist(state, action: PayloadAction<string>) {
      state.playlists = state.playlists.filter((p) => p.id !== action.payload);
    },
    addStationToPlaylist(
      state,
      action: PayloadAction<{ playlistId: string; station: RadioStation }>
    ) {
      const { playlistId, station } = action.payload;
      const pl = state.playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      if (!pl.stationIds.includes(station.stationuuid)) {
        pl.stationIds.push(station.stationuuid);
        pl.updatedAt = Date.now();
      }
      if (!state.favorites.some((s) => s.stationuuid === station.stationuuid)) {
        state.favorites.unshift(station);
      }
    },
    removeStationFromPlaylist(
      state,
      action: PayloadAction<{ playlistId: string; stationId: string }>
    ) {
      const pl = state.playlists.find((p) => p.id === action.payload.playlistId);
      if (pl) {
        pl.stationIds = pl.stationIds.filter((id) => id !== action.payload.stationId);
        pl.updatedAt = Date.now();
      }
    },
    reorderPlaylistStations(
      state,
      action: PayloadAction<{ playlistId: string; fromIndex: number; toIndex: number }>
    ) {
      const { playlistId, fromIndex, toIndex } = action.payload;
      const pl = state.playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= pl.stationIds.length ||
        toIndex >= pl.stationIds.length
      ) {
        return;
      }
      const [moved] = pl.stationIds.splice(fromIndex, 1);
      pl.stationIds.splice(toIndex, 0, moved);
      pl.updatedAt = Date.now();
    },
    importLibraryMerge(
      state,
      action: PayloadAction<{ favorites: RadioStation[]; playlists: Playlist[] }>
    ) {
      const existingFavIds = new Set(state.favorites.map((s) => s.stationuuid));
      for (const fav of action.payload.favorites) {
        if (!existingFavIds.has(fav.stationuuid)) {
          state.favorites.push(fav);
          existingFavIds.add(fav.stationuuid);
        }
      }
      const existingPlIds = new Set(state.playlists.map((p) => p.id));
      for (const pl of action.payload.playlists) {
        if (!existingPlIds.has(pl.id)) {
          state.playlists.push(pl);
          existingPlIds.add(pl.id);
        }
      }
    },
  },
});

export const {
  hydrateLibrary,
  toggleFavorite,
  addFavorite,
  addManyFavorites,
  removeFavorite,
  reorderFavorites,
  recordRecent,
  clearRecent,
  addPlaylist,
  renamePlaylist,
  deletePlaylist,
  addStationToPlaylist,
  removeStationFromPlaylist,
  reorderPlaylistStations,
  importLibraryMerge,
} = librarySlice.actions;

export default librarySlice.reducer;

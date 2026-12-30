import type { RadioStation } from './stationModel';

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  stationIds: string[];
  createdAt: number;
  updatedAt: number;
}

export interface RecentStationEntry {
  station: RadioStation;
  playedAt: number;
}

export interface LibraryBackupPayload {
  app: 'SD-Radio';
  version: 1;
  exportedAt: string;
  favorites: RadioStation[];
  playlists: Playlist[];
  recent?: RecentStationEntry[];
}

export interface SharedCollectionPayload {
  v: 1;
  title: string;
  stations: Array<{
    u: string; // stationuuid
    n: string; // name
    r: string; // stream url
    c?: string; // country
    cc?: string; // countrycode
    s?: string; // state
    l?: string; // language
    t?: string; // tags
    f?: string; // favicon
  }>;
}

export function createPlaylist(name: string, description = ''): Playlist {
  const now = Date.now();
  return {
    id: `pl_${now.toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Untitled Playlist',
    description: description.trim() || undefined,
    stationIds: [],
    createdAt: now,
    updatedAt: now,
  };
}

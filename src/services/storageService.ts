import { STORAGE_KEYS } from '../constants/radio';
import type { Playlist, RecentStationEntry } from '../models/playlistModel';
import { DEFAULT_PREFERENCES, type UserPreferences } from '../models/preferencesModel';
import type { RadioStation } from '../models/stationModel';

const DB_NAME = 'sd-radio-db';
const DB_VERSION = 1;
const STORE_LIBRARY = 'library';

const KEY_FAVORITES = 'favorites';
const KEY_PLAYLISTS = 'playlists';
const KEY_RECENT = 'recent';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_LIBRARY)) {
        db.createObjectStore(STORE_LIBRARY);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
  return dbPromise;
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LIBRARY, 'readonly');
    const store = tx.objectStore(STORE_LIBRARY);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T) ?? null);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_LIBRARY, 'readwrite');
    const store = tx.objectStore(STORE_LIBRARY);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function safeReadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy mode errors
  }
}

export const storageService = {
  loadPreferences(): UserPreferences {
    const stored = safeReadLocal<Partial<UserPreferences>>(STORAGE_KEYS.PREFERENCES, {});
    return {
      ...DEFAULT_PREFERENCES,
      ...stored,
      volume:
        typeof stored.volume === 'number' && stored.volume >= 0 && stored.volume <= 1
          ? stored.volume
          : DEFAULT_PREFERENCES.volume,
      exploredCountries: Array.isArray(stored.exploredCountries)
        ? stored.exploredCountries.slice(0, 16)
        : [],
    };
  },

  savePreferences(prefs: UserPreferences): void {
    safeWriteLocal(STORAGE_KEYS.PREFERENCES, prefs);
  },

  loadLastStation(): RadioStation | null {
    return safeReadLocal<RadioStation | null>(STORAGE_KEYS.LAST_STATION, null);
  },

  saveLastStation(station: RadioStation | null): void {
    safeWriteLocal(STORAGE_KEYS.LAST_STATION, station);
  },

  async loadLibrary(): Promise<{
    favorites: RadioStation[];
    playlists: Playlist[];
    recent: RecentStationEntry[];
  }> {
    try {
      const [favorites, playlists, recent] = await Promise.all([
        idbGet<RadioStation[]>(KEY_FAVORITES),
        idbGet<Playlist[]>(KEY_PLAYLISTS),
        idbGet<RecentStationEntry[]>(KEY_RECENT),
      ]);
      return {
        favorites:
          Array.isArray(favorites)
            ? favorites
            : safeReadLocal<RadioStation[]>(STORAGE_KEYS.FAVORITES_FALLBACK, []),
        playlists:
          Array.isArray(playlists)
            ? playlists
            : safeReadLocal<Playlist[]>(STORAGE_KEYS.PLAYLISTS_FALLBACK, []),
        recent:
          Array.isArray(recent)
            ? recent
            : safeReadLocal<RecentStationEntry[]>(STORAGE_KEYS.RECENT_FALLBACK, []),
      };
    } catch {
      return {
        favorites: safeReadLocal<RadioStation[]>(STORAGE_KEYS.FAVORITES_FALLBACK, []),
        playlists: safeReadLocal<Playlist[]>(STORAGE_KEYS.PLAYLISTS_FALLBACK, []),
        recent: safeReadLocal<RecentStationEntry[]>(STORAGE_KEYS.RECENT_FALLBACK, []),
      };
    }
  },

  async saveFavorites(favorites: RadioStation[]): Promise<void> {
    safeWriteLocal(STORAGE_KEYS.FAVORITES_FALLBACK, favorites);
    try {
      await idbSet(KEY_FAVORITES, favorites);
    } catch {
      // Fallback already written
    }
  },

  async savePlaylists(playlists: Playlist[]): Promise<void> {
    safeWriteLocal(STORAGE_KEYS.PLAYLISTS_FALLBACK, playlists);
    try {
      await idbSet(KEY_PLAYLISTS, playlists);
    } catch {
      // Fallback already written
    }
  },

  async saveRecent(recent: RecentStationEntry[]): Promise<void> {
    const trimmed = recent.slice(0, 40);
    safeWriteLocal(STORAGE_KEYS.RECENT_FALLBACK, trimmed);
    try {
      await idbSet(KEY_RECENT, trimmed);
    } catch {
      // Fallback already written
    }
  },
};

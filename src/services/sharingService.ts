import type { LibraryBackupPayload, Playlist, SharedCollectionPayload } from '../models/playlistModel';
import { normalizeStation, type RadioStation } from '../models/stationModel';
import { safeBase64UrlDecode, safeBase64UrlEncode } from '../utils/formatters';

const MAX_COLLECTION_URL_STATIONS = 18;

export const sharingService = {
  buildStationShareUrl(station: RadioStation): string {
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}/`
        : 'https://sd-radio.vercel.app/';
    const url = new URL(base);
    url.searchParams.set('station', station.stationuuid);
    // Include compact fallback metadata so recipients can still preview/play even if directory lookup fails
    const meta = safeBase64UrlEncode(
      JSON.stringify({
        n: station.name.slice(0, 80),
        r: station.url_resolved || station.url,
        c: station.country,
        cc: station.countrycode,
        s: station.state,
        l: station.language,
        t: station.tags.slice(0, 60),
      })
    );
    if (meta.length <= 700) {
      url.searchParams.set('meta', meta);
    }
    return url.toString();
  },

  parseSharedStationMeta(metaParam: string | null): Partial<RadioStation> | null {
    if (!metaParam) return null;
    try {
      const parsed = JSON.parse(safeBase64UrlDecode(metaParam)) as Record<string, string>;
      if (!parsed.n || !parsed.r) return null;
      return {
        name: parsed.n,
        url: parsed.r,
        url_resolved: parsed.r,
        country: parsed.c || '',
        countrycode: parsed.cc || '',
        state: parsed.s || '',
        language: parsed.l || '',
        tags: parsed.t || '',
      };
    } catch {
      return null;
    }
  },

  buildCollectionShareUrl(
    title: string,
    stations: RadioStation[]
  ): { url: string | null; tooLarge: boolean } {
    if (stations.length > MAX_COLLECTION_URL_STATIONS) {
      return { url: null, tooLarge: true };
    }
    const payload: SharedCollectionPayload = {
      v: 1,
      title: title.slice(0, 60),
      stations: stations.map((s) => ({
        u: s.stationuuid,
        n: s.name.slice(0, 64),
        r: s.url_resolved || s.url,
        c: s.country || undefined,
        cc: s.countrycode || undefined,
        s: s.state || undefined,
        l: s.language || undefined,
        t: s.tags ? s.tags.slice(0, 48) : undefined,
      })),
    };
    const encoded = safeBase64UrlEncode(JSON.stringify(payload));
    if (encoded.length > 3500) {
      return { url: null, tooLarge: true };
    }
    const base =
      typeof window !== 'undefined'
        ? `${window.location.origin}/`
        : 'https://sd-radio.vercel.app/';
    const url = new URL(base);
    url.searchParams.set('collection', encoded);
    return { url: url.toString(), tooLarge: false };
  },

  parseSharedCollection(encoded: string): { title: string; stations: RadioStation[] } | null {
    try {
      const parsed = JSON.parse(safeBase64UrlDecode(encoded)) as SharedCollectionPayload;
      if (!parsed || parsed.v !== 1 || !Array.isArray(parsed.stations)) return null;
      const stations = parsed.stations
        .filter((item) => item && item.u && item.n && item.r)
        .map((item) =>
          normalizeStation({
            stationuuid: item.u,
            name: item.n,
            url: item.r,
            url_resolved: item.r,
            country: item.c || '',
            countrycode: item.cc || '',
            state: item.s || '',
            language: item.l || '',
            tags: item.t || '',
          })
        );
      if (stations.length === 0) return null;
      return {
        title: String(parsed.title || 'Shared Collection').slice(0, 80),
        stations,
      };
    } catch {
      return null;
    }
  },

  async shareLink(title: string, text: string, url: string): Promise<'shared' | 'copied' | 'failed'> {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return 'shared';
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          return 'failed';
        }
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      return 'copied';
    } catch {
      return 'failed';
    }
  },

  exportLibraryJson(favorites: RadioStation[], playlists: Playlist[]): string {
    const payload: LibraryBackupPayload = {
      app: 'SD-Radio',
      version: 1,
      exportedAt: new Date().toISOString(),
      favorites,
      playlists,
    };
    return JSON.stringify(payload, null, 2);
  },

  validateAndParseBackup(rawJson: string): {
    favorites: RadioStation[];
    playlists: Playlist[];
  } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Invalid JSON file. Please choose a valid SD-Radio backup.');
    }

    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Backup file format is unrecognized.');
    }

    const data = parsed as Partial<LibraryBackupPayload>;
    if (!Array.isArray(data.favorites) && !Array.isArray(data.playlists)) {
      throw new Error('Backup file does not contain favorites or playlists.');
    }

    const favorites = (Array.isArray(data.favorites) ? data.favorites : [])
      .filter((item): item is RadioStation => Boolean(item && typeof item === 'object'))
      .map(normalizeStation)
      .filter((s) => Boolean(s.stationuuid && s.url_resolved));

    const playlists = (Array.isArray(data.playlists) ? data.playlists : [])
      .filter((pl): pl is Playlist => Boolean(pl && typeof pl === 'object' && pl.id && pl.name))
      .map((pl) => ({
        id: String(pl.id),
        name: String(pl.name).trim().slice(0, 80) || 'Imported Playlist',
        description: pl.description ? String(pl.description).slice(0, 200) : undefined,
        stationIds: Array.isArray(pl.stationIds)
          ? pl.stationIds.filter((id): id is string => typeof id === 'string')
          : [],
        createdAt: Number(pl.createdAt) || Date.now(),
        updatedAt: Date.now(),
      }));

    return { favorites, playlists };
  },
};

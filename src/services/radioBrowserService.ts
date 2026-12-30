import { RADIO_API_MIRRORS, DEFAULT_PAGE_SIZE } from '../constants/radio';
import {
  normalizeStation,
  type CountryInfo,
  type LanguageInfo,
  type RadioStation,
  type StateInfo,
  type StationQueryParams,
  type TagInfo,
} from '../models/stationModel';

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const DEFAULT_TTL_MS = 3 * 60 * 1000; // 3 minutes
const METADATA_TTL_MS = 15 * 60 * 1000; // 15 minutes

const responseCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();
let preferredMirrorIndex = 0;

function buildUrl(mirror: string, path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const url = new URL(`${mirror}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }
  return url.toString();
}

async function fetchWithMirrors<T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined>,
  options?: { signal?: AbortSignal; ttlMs?: number; skipCache?: boolean; method?: 'GET' | 'POST' }
): Promise<T> {
  const method = options?.method ?? 'GET';
  const cacheKey = `${method}:${path}:${JSON.stringify(params || {})}`;

  if (method === 'GET' && !options?.skipCache && !options?.signal) {
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const inflight = inflightRequests.get(cacheKey);
    if (inflight) {
      return inflight as Promise<T>;
    }
  } else if (method === 'GET' && !options?.skipCache) {
    // Still serve cached responses immediately even when caller passes an AbortSignal
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
  }

  const requestPromise = (async (): Promise<T> => {
    let lastError: unknown;
    const totalMirrors = RADIO_API_MIRRORS.length;

    for (let attempt = 0; attempt < totalMirrors; attempt++) {
      if (options?.signal?.aborted) {
        throw new DOMException('Request aborted', 'AbortError');
      }
      const mirrorIndex = (preferredMirrorIndex + attempt) % totalMirrors;
      const mirror = RADIO_API_MIRRORS[mirrorIndex];
      const url = buildUrl(mirror, path, params);

      try {
        const res = await fetch(url, {
          method,
          signal: options?.signal,
          headers: {
            Accept: 'application/json',
          },
        });

        if (!res.ok) {
          throw new Error(`Radio directory returned ${res.status} (${mirror})`);
        }

        const data = (await res.json()) as T;
        preferredMirrorIndex = mirrorIndex;

        if (method === 'GET' && !options?.skipCache) {
          responseCache.set(cacheKey, {
            data,
            expiresAt: Date.now() + (options?.ttlMs ?? DEFAULT_TTL_MS),
          });
        }
        return data;
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          throw err;
        }
        lastError = err;
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error('Unable to reach radio directory mirrors. Please check your connection.');
  })();

  if (method === 'GET' && !options?.skipCache && !options?.signal) {
    inflightRequests.set(cacheKey, requestPromise);
    requestPromise.finally(() => {
      inflightRequests.delete(cacheKey);
    });
  }

  return requestPromise;
}

export const radioBrowserService = {
  async searchStations(
    query: StationQueryParams,
    signal?: AbortSignal
  ): Promise<RadioStation[]> {
    const params: Record<string, string | number | boolean | undefined> = {
      name: query.name?.trim() || undefined,
      country: query.country?.trim() || undefined,
      countrycode: query.countrycode?.trim().toUpperCase() || undefined,
      state: query.state?.trim() || undefined,
      language: query.language?.trim().toLowerCase() || undefined,
      tag: query.tag?.trim().toLowerCase() || undefined,
      order: query.order ?? 'votes',
      reverse: query.reverse ?? true,
      limit: Math.min(query.limit ?? DEFAULT_PAGE_SIZE, 100),
      offset: query.offset ?? 0,
      hidebroken: query.hidebroken ?? true,
    };

    const raw = await fetchWithMirrors<Partial<RadioStation>[]>('/json/stations/search', params, {
      signal,
    });

    const seen = new Set<string>();
    const results: RadioStation[] = [];
    for (const item of raw) {
      const normalized = normalizeStation(item);
      if (normalized.stationuuid && normalized.url_resolved && !seen.has(normalized.stationuuid)) {
        seen.add(normalized.stationuuid);
        results.push(normalized);
      }
    }
    return results;
  },

  async getStationsByUuid(uuids: string[], signal?: AbortSignal): Promise<RadioStation[]> {
    if (!uuids.length) return [];
    const raw = await fetchWithMirrors<Partial<RadioStation>[]>(
      '/json/stations/byuuid',
      { uuids: uuids.slice(0, 50).join(',') },
      { signal }
    );
    return raw.map(normalizeStation).filter((s) => Boolean(s.stationuuid && s.url_resolved));
  },

  async getStationByUuid(uuid: string, signal?: AbortSignal): Promise<RadioStation | null> {
    const stations = await this.getStationsByUuid([uuid], signal);
    return stations[0] ?? null;
  },

  async getTopStations(
    options: { limit?: number; countrycode?: string } = {},
    signal?: AbortSignal
  ): Promise<RadioStation[]> {
    return this.searchStations(
      {
        countrycode: options.countrycode,
        order: 'clickcount',
        reverse: true,
        limit: options.limit ?? 12,
        hidebroken: true,
      },
      signal
    );
  },

  async getCountries(signal?: AbortSignal): Promise<CountryInfo[]> {
    const raw = await fetchWithMirrors<CountryInfo[]>(
      '/json/countries',
      { order: 'stationcount', reverse: true, hidebroken: true },
      { signal, ttlMs: METADATA_TTL_MS }
    );
    return raw.filter((c) => c.iso_3166_1 && c.name && c.stationcount > 0);
  },

  async getStates(country = 'India', signal?: AbortSignal): Promise<StateInfo[]> {
    const raw = await fetchWithMirrors<StateInfo[]>(
      `/json/states/${encodeURIComponent(country)}/`,
      { order: 'stationcount', reverse: true, hidebroken: true },
      { signal, ttlMs: METADATA_TTL_MS }
    );
    return raw.filter((s) => s.name && s.name.trim().length > 0 && s.stationcount > 0);
  },

  async getLanguages(limit = 60, signal?: AbortSignal): Promise<LanguageInfo[]> {
    const raw = await fetchWithMirrors<LanguageInfo[]>(
      '/json/languages',
      { order: 'stationcount', reverse: true, hidebroken: true, limit },
      { signal, ttlMs: METADATA_TTL_MS }
    );
    return raw.filter((l) => l.name && l.name.trim().length > 0 && l.stationcount > 0);
  },

  async getTags(limit = 40, signal?: AbortSignal): Promise<TagInfo[]> {
    const raw = await fetchWithMirrors<TagInfo[]>(
      '/json/tags',
      { order: 'stationcount', reverse: true, hidebroken: true, limit },
      { signal, ttlMs: METADATA_TTL_MS }
    );
    return raw.filter((t) => t.name && t.name.trim().length > 0 && t.stationcount > 0);
  },

  async registerClick(stationuuid: string): Promise<void> {
    if (!stationuuid) return;
    try {
      await fetchWithMirrors(`/json/url/${encodeURIComponent(stationuuid)}`, undefined, {
        skipCache: true,
        method: 'GET',
      });
    } catch {
      // Non-critical telemetry; ignore failures silently
    }
  },

  async reportBroken(stationuuid: string): Promise<boolean> {
    if (!stationuuid) return false;
    try {
      await fetchWithMirrors(`/json/url/${encodeURIComponent(stationuuid)}`, undefined, {
        skipCache: true,
        method: 'GET',
      });
      return true;
    } catch {
      return false;
    }
  },

  clearCache(): void {
    responseCache.clear();
  },
};

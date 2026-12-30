export interface RadioStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  state: string;
  language: string;
  languagecodes?: string;
  votes: number;
  codec: string;
  bitrate: number;
  lastcheckok: number;
  clickcount: number;
  clicktrend?: number;
  geo_lat?: number | null;
  geo_long?: number | null;
  /** Extracted ONLY when the station name/tags explicitly declare a valid broadcast frequency */
  frequency?: string | null;
}

export interface CountryInfo {
  name: string;
  iso_3166_1: string;
  stationcount: number;
}

export interface StateInfo {
  name: string;
  country: string;
  stationcount: number;
}

export interface LanguageInfo {
  name: string;
  iso_639?: string | null;
  stationcount: number;
}

export interface TagInfo {
  name: string;
  stationcount: number;
}

export interface StationQueryParams {
  name?: string;
  country?: string;
  countrycode?: string;
  state?: string;
  language?: string;
  tag?: string;
  order?: 'votes' | 'clickcount' | 'clicktrend' | 'name' | 'bitrate' | 'random';
  reverse?: boolean;
  limit?: number;
  offset?: number;
  hidebroken?: boolean;
}

export type StreamStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'error';

export interface StreamErrorInfo {
  code: 'mixed-content' | 'network' | 'unsupported' | 'decode' | 'dead-url' | 'offline' | 'unknown';
  message: string;
  detail?: string;
}

export function normalizeStation(raw: Partial<RadioStation>): RadioStation {
  const name = (raw.name || 'Unnamed Station').trim();
  const tags = (raw.tags || '').trim();
  return {
    stationuuid: String(raw.stationuuid || ''),
    name,
    url: String(raw.url || '').trim(),
    url_resolved: String(raw.url_resolved || raw.url || '').trim(),
    homepage: String(raw.homepage || '').trim(),
    favicon: String(raw.favicon || '').trim(),
    tags,
    country: String(raw.country || '').trim(),
    countrycode: String(raw.countrycode || '').trim().toUpperCase(),
    state: String(raw.state || '').trim(),
    language: String(raw.language || '').trim(),
    languagecodes: raw.languagecodes,
    votes: Number(raw.votes || 0),
    codec: String(raw.codec || '').trim().toUpperCase(),
    bitrate: Number(raw.bitrate || 0),
    lastcheckok: Number(raw.lastcheckok ?? 1),
    clickcount: Number(raw.clickcount || 0),
    clicktrend: Number(raw.clicktrend || 0),
    geo_lat: raw.geo_lat ?? null,
    geo_long: raw.geo_long ?? null,
    frequency: raw.frequency ?? extractVerifiedFrequency(name, tags),
  };
}

/**
 * Extracts a broadcast frequency ONLY when explicitly stated in the station's
 * own name or metadata tags (e.g. "Radio Mirchi 98.3 FM", "104.8 FM").
 * Never fabricates or guesses frequencies.
 */
export function extractVerifiedFrequency(name: string, tags = ''): string | null {
  const combined = `${name} ${tags}`;
  // Match FM frequencies in 76.0 - 108.0 MHz explicitly labelled FM or MHz
  const fmMatch = combined.match(/\b((?:7[6-9]|8\d|9\d|10[0-8])(?:\.\d{1,2})?)\s*(?:fm|mhz)\b/i);
  if (fmMatch) {
    const val = parseFloat(fmMatch[1]);
    if (val >= 76 && val <= 108) {
      return `${val.toFixed(1)} FM`;
    }
  }
  const prefixFmMatch = combined.match(/\bfm\s*((?:7[6-9]|8\d|9\d|10[0-8])(?:\.\d{1,2})?)\b/i);
  if (prefixFmMatch) {
    const val = parseFloat(prefixFmMatch[1]);
    if (val >= 76 && val <= 108) {
      return `${val.toFixed(1)} FM`;
    }
  }
  // Match AM frequencies (530 - 1710 kHz)
  const amMatch = combined.match(/\b(5[3-9]\d|[6-9]\d\d|1[0-6]\d\d|17[0-1]\d)\s*(?:am|khz)\b/i);
  if (amMatch) {
    return `${amMatch[1]} AM`;
  }
  return null;
}

export function getStationStreamUrl(station: RadioStation): string {
  return station.url_resolved || station.url;
}

export function getStationPrimaryTag(station: RadioStation): string {
  if (!station.tags) return 'Radio';
  const first = station.tags
    .split(',')
    .map((t) => t.trim())
    .find((t) => t.length > 0 && t.length <= 22);
  if (!first) return 'Radio';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

export function getStationTagsList(station: RadioStation, max = 3): string[] {
  if (!station.tags) return [];
  return station.tags
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 24)
    .slice(0, max);
}

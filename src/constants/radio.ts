export const RADIO_API_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
  'https://all.api.radio-browser.info',
] as const;

export const STORAGE_KEYS = {
  PREFERENCES: 'sd_radio_preferences_v1',
  FAVORITES_FALLBACK: 'sd_radio_favorites_v1',
  PLAYLISTS_FALLBACK: 'sd_radio_playlists_v1',
  RECENT_FALLBACK: 'sd_radio_recent_v1',
  LAST_STATION: 'sd_radio_last_station_v1',
} as const;

export const DEFAULT_PAGE_SIZE = 24;

export interface CategoryOption {
  id: string;
  label: string;
  tag: string;
}

export const DISCOVERY_CATEGORIES: CategoryOption[] = [
  { id: 'all', label: 'All', tag: '' },
  { id: 'music', label: 'Music', tag: 'music' },
  { id: 'news', label: 'News', tag: 'news' },
  { id: 'talk', label: 'Talk', tag: 'talk' },
  { id: 'sports', label: 'Sports', tag: 'sports' },
  { id: 'religious', label: 'Religious', tag: 'religious' },
  { id: 'classical', label: 'Classical', tag: 'classical' },
  { id: 'bollywood', label: 'Bollywood', tag: 'bollywood' },
  { id: 'educational', label: 'Educational', tag: 'education' },
  { id: 'entertainment', label: 'Entertainment', tag: 'entertainment' },
  { id: 'jazz', label: 'Jazz', tag: 'jazz' },
  { id: 'ambient', label: 'Ambient', tag: 'ambient' },
];

export const POPULAR_COUNTRIES = [
  { code: 'IN', name: 'India' },
  { code: 'US', name: 'United States' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'JP', name: 'Japan' },
  { code: 'DE', name: 'Germany' },
  { code: 'FR', name: 'France' },
  { code: 'AU', name: 'Australia' },
  { code: 'CA', name: 'Canada' },
  { code: 'BR', name: 'Brazil' },
  { code: 'KR', name: 'South Korea' },
  { code: 'ES', name: 'Spain' },
  { code: 'IT', name: 'Italy' },
] as const;

export const INDIA_PRIORITY_STATES = [
  'West Bengal',
  'Maharashtra',
  'Tamil Nadu',
  'Karnataka',
  'Delhi',
  'Kerala',
  'Uttar Pradesh',
  'Punjab',
  'Gujarat',
  'Rajasthan',
  'Telangana',
  'Andhra Pradesh',
  'Madhya Pradesh',
  'Bihar',
  'Odisha',
  'Assam',
] as const;

export interface FmBandSpec {
  code: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
  note: string;
}

export const FM_BAND_SPECS: Record<string, FmBandSpec> = {
  IN: {
    code: 'IN',
    label: 'India FM Band',
    min: 87.5,
    max: 108.0,
    step: 0.1,
    unit: 'MHz',
    note: 'Standard Indian VHF FM band (87.5–108.0 MHz, 100 kHz step). Only stations whose metadata explicitly lists a frequency are mapped.',
  },
  JP: {
    code: 'JP',
    label: 'Japan FM Band',
    min: 76.0,
    max: 95.0,
    step: 0.1,
    unit: 'MHz',
    note: 'Japanese FM band (76.0–95.0 MHz, 100 kHz step).',
  },
  US: {
    code: 'US',
    label: 'North America FM Band',
    min: 87.9,
    max: 107.9,
    step: 0.2,
    unit: 'MHz',
    note: 'US/Canada FM band uses odd-tenth channel spacing (200 kHz step).',
  },
  GB: {
    code: 'GB',
    label: 'United Kingdom FM Band',
    min: 87.5,
    max: 108.0,
    step: 0.1,
    unit: 'MHz',
    note: 'UK VHF FM band (87.5–108.0 MHz, 100 kHz step).',
  },
  WORLD: {
    code: 'WORLD',
    label: 'Global Discovery Dial',
    min: 76.0,
    max: 108.0,
    step: 0.1,
    unit: 'MHz',
    note: 'Internet radio streams do not universally possess FM frequencies. This dial matches stations with explicitly listed frequencies across the global directory.',
  },
};

export function getFmBandSpec(code: string): FmBandSpec {
  if (FM_BAND_SPECS[code]) return FM_BAND_SPECS[code];
  if (code === 'CA' || code === 'MX') return FM_BAND_SPECS.US;
  return {
    code,
    label: `${code} FM Band`,
    min: 87.5,
    max: 108.0,
    step: 0.1,
    unit: 'MHz',
    note: 'Standard ITU Region 1/3 FM band (87.5–108.0 MHz, 100 kHz step). Only verified metadata frequencies are matched.',
  };
}

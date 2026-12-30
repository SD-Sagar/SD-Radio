export interface UserPreferences {
  defaultRegion: 'IN' | 'WORLD';
  volume: number;
  muted: boolean;
  autoResumeLastStation: boolean;
  compactCards: boolean;
  showExpandedPanelDesktop: boolean;
  reducedMotion: boolean;
  preferHttpsStreams: boolean;
  exploredCountries: Array<{
    code: string;
    name: string;
    visitedAt: number;
  }>;
  lastStationUuid: string | null;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  defaultRegion: 'IN',
  volume: 0.8,
  muted: false,
  autoResumeLastStation: false,
  compactCards: false,
  showExpandedPanelDesktop: true,
  reducedMotion: false,
  preferHttpsStreams: false,
  exploredCountries: [],
  lastStationUuid: null,
};

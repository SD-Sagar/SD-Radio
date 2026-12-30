export interface NowPlayingInfo {
  stationUuid: string;
  raw: string | null;
  artist: string | null;
  title: string | null;
  supported: boolean;
  updatedAt: number;
}

interface ApiNowPlayingResponse {
  supported?: boolean;
  raw?: string | null;
  artist?: string | null;
  title?: string | null;
}

export const nowPlayingService = {
  async fetchForStream(
    stationUuid: string,
    streamUrl: string,
    signal?: AbortSignal
  ): Promise<NowPlayingInfo | null> {
    if (!streamUrl || !stationUuid) return null;

    try {
      const endpoint = `/api/now-playing?url=${encodeURIComponent(streamUrl)}`;
      const res = await fetch(endpoint, {
        method: 'GET',
        signal,
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) return null;

      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        // E.g. running plain `vite dev` where /api returns index.html
        return null;
      }

      const data = (await res.json()) as ApiNowPlayingResponse;
      return {
        stationUuid,
        raw: data.raw ?? null,
        artist: data.artist ?? null,
        title: data.title ?? null,
        supported: Boolean(data.supported),
        updatedAt: Date.now(),
      };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return null;
      return null;
    }
  },
};

export function formatNowPlayingLabel(info: NowPlayingInfo | null): string | null {
  if (!info) return null;
  if (info.artist && info.title) return `${info.artist} — ${info.title}`;
  return info.title || info.raw || null;
}

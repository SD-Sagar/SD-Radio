import { useEffect, useRef } from 'react';
import { getStationStreamUrl } from '../models/stationModel';
import { setNowPlaying } from '../redux/slices/playerSlice';
import { mediaSessionService } from '../services/mediaSessionService';
import { nowPlayingService } from '../services/nowPlayingService';
import { useAppDispatch, useAppSelector } from './useStore';

const POLL_INTERVAL_MS = 18_000;

/**
 * Global live ICY song-title poller.
 * Mounted once at the app root so song names keep updating seamlessly
 * as tracks or stations change across every route and screen size.
 */
export function useNowPlaying(): void {
  const dispatch = useAppDispatch();
  const station = useAppSelector((s) => s.player.currentStation);
  const status = useAppSelector((s) => s.player.status);
  const isOnline = useAppSelector((s) => s.ui.isOnline);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    abortRef.current?.abort();

    if (!station || status !== 'playing' || !isOnline) {
      return;
    }

    const streamUrl = getStationStreamUrl(station);
    if (!streamUrl) return;

    let cancelled = false;
    let intervalId: number | null = null;

    const fetchOnce = async () => {
      if (cancelled || document.visibilityState === 'hidden') return;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const info = await nowPlayingService.fetchForStream(
        station.stationuuid,
        streamUrl,
        controller.signal
      );

      if (cancelled || controller.signal.aborted || !info) return;

      dispatch(setNowPlaying(info));
      if (info.title || info.raw) {
        mediaSessionService.updateMetadata(station, info);
      }
    };

    // Fetch immediately when playback begins or station changes
    void fetchOnce();

    // Poll gently while actively listening
    intervalId = window.setInterval(() => {
      void fetchOnce();
    }, POLL_INTERVAL_MS);

    // Refresh immediately when returning to the app/tab
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void fetchOnce();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      abortRef.current?.abort();
      if (intervalId !== null) window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [station, status, isOnline, dispatch]);
}

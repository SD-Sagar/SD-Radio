import { useEffect, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import { store } from '../store/store';
import { playerController } from '../../controllers/playerController';
import { hydrateLibrary } from '../../redux/slices/librarySlice';
import {
  hydrateLastStation,
  setMuted,
  setPanelOpenDesktop,
  setVolume,
} from '../../redux/slices/playerSlice';
import { hydratePreferences } from '../../redux/slices/preferencesSlice';
import {
  pushToast,
  setOnlineStatus,
  setSharedCollectionPreview,
  setSharedStationPreview,
} from '../../redux/slices/uiSlice';
import { audioEngine } from '../../services/audioService';
import { normalizeStation } from '../../models/stationModel';
import { radioBrowserService } from '../../services/radioBrowserService';
import { sharingService } from '../../services/sharingService';
import { storageService } from '../../services/storageService';
import { useNowPlaying } from '../../hooks/useNowPlaying';

function Bootstrapper({ children }: { children: ReactNode }) {
  useNowPlaying();

  useEffect(() => {
    // 1. Hydrate preferences synchronously
    const prefs = storageService.loadPreferences();
    store.dispatch(hydratePreferences(prefs));
    store.dispatch(setVolume(prefs.volume));
    store.dispatch(setMuted(prefs.muted));
    store.dispatch(setPanelOpenDesktop(prefs.showExpandedPanelDesktop));
    audioEngine.setVolume(prefs.volume);
    audioEngine.setMuted(prefs.muted);

    // 2. Hydrate last station (without auto-playing against browser policy)
    const lastStation = storageService.loadLastStation();
    if (lastStation) {
      store.dispatch(hydrateLastStation(lastStation));
    }

    // 3. Hydrate library from IndexedDB / localStorage fallback
    void storageService.loadLibrary().then((library) => {
      store.dispatch(hydrateLibrary(library));
    });

    // 4. Bind singleton audio engine + Media Session
    playerController.bindEngine();

    // 5. Network status listeners
    const handleOnline = () => {
      store.dispatch(setOnlineStatus(true));
      store.dispatch(pushToast({ message: 'Back online. Live streaming restored.', tone: 'success' }));
    };
    const handleOffline = () => {
      store.dispatch(setOnlineStatus(false));
      store.dispatch(
        pushToast({
          message: 'Offline mode — your local library remains available.',
          tone: 'warning',
        })
      );
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // 6. Inspect URL for shared station or collection
    const params = new URLSearchParams(window.location.search);
    const sharedStationId = params.get('station');
    const sharedMeta = params.get('meta');
    const sharedCollection = params.get('collection');

    if (sharedStationId) {
      const fallbackMeta = sharingService.parseSharedStationMeta(sharedMeta);
      void radioBrowserService
        .getStationByUuid(sharedStationId)
        .then((station) => {
          if (station) {
            store.dispatch(setSharedStationPreview(station));
          } else if (fallbackMeta) {
            store.dispatch(
              setSharedStationPreview(
                normalizeStation({ ...fallbackMeta, stationuuid: sharedStationId })
              )
            );
          } else {
            store.dispatch(
              pushToast({ message: 'Shared station could not be found in the directory.', tone: 'warning' })
            );
          }
        })
        .catch(() => {
          if (fallbackMeta) {
            store.dispatch(
              setSharedStationPreview(
                normalizeStation({ ...fallbackMeta, stationuuid: sharedStationId })
              )
            );
          }
        });
    } else if (sharedCollection) {
      const decoded = sharingService.parseSharedCollection(sharedCollection);
      if (decoded) {
        store.dispatch(setSharedCollectionPreview(decoded));
      } else {
        store.dispatch(
          pushToast({ message: 'Shared collection link appears invalid or incomplete.', tone: 'warning' })
        );
      }
    }

    // 7. Register Service Worker for PWA installability & offline shell
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {
          // Non-fatal
        });
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return <>{children}</>;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <Provider store={store}>
      <Bootstrapper>{children}</Bootstrapper>
    </Provider>
  );
}

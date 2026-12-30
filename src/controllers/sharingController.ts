import { store } from '../app/store/store';
import type { RadioStation } from '../models/stationModel';
import { pushToast } from '../redux/slices/uiSlice';
import { sharingService } from '../services/sharingService';

export const sharingController = {
  async shareStation(station: RadioStation): Promise<void> {
    const url = sharingService.buildStationShareUrl(station);
    const result = await sharingService.shareLink(
      `${station.name} — SD-Radio`,
      `Listen live to ${station.name} on SD-Radio.`,
      url
    );
    if (result === 'shared') {
      store.dispatch(pushToast({ message: `Shared "${station.name}"`, tone: 'success' }));
    } else if (result === 'copied') {
      store.dispatch(pushToast({ message: 'Station share link copied to clipboard.', tone: 'success' }));
    } else {
      store.dispatch(pushToast({ message: 'Share cancelled or unavailable.', tone: 'warning' }));
    }
  },

  async shareCollection(title: string, stations: RadioStation[]): Promise<void> {
    if (stations.length === 0) {
      store.dispatch(pushToast({ message: 'No stations to share in this collection.', tone: 'warning' }));
      return;
    }
    const { url, tooLarge } = sharingService.buildCollectionShareUrl(title, stations);
    if (tooLarge || !url) {
      store.dispatch(
        pushToast({
          message: 'Collection is large — use JSON Export to share it cleanly.',
          tone: 'info',
        })
      );
      return;
    }
    const result = await sharingService.shareLink(
      `${title} — SD-Radio Collection`,
      `Check out ${stations.length} radio stations in "${title}" on SD-Radio.`,
      url
    );
    if (result === 'shared') {
      store.dispatch(pushToast({ message: `Shared "${title}" collection.`, tone: 'success' }));
    } else if (result === 'copied') {
      store.dispatch(pushToast({ message: 'Collection share link copied to clipboard.', tone: 'success' }));
    }
  },

  downloadBackup(jsonContent: string): void {
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sd-radio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    store.dispatch(pushToast({ message: 'Library backup downloaded.', tone: 'success' }));
  },
};

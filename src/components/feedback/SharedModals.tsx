import { useState } from 'react';
import { X, Play, Heart, Plus, Check, Share2, Radio } from 'lucide-react';
import { playerController } from '../../controllers/playerController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import {
  addFavorite,
  addManyFavorites,
  addPlaylist,
  addStationToPlaylist,
} from '../../redux/slices/librarySlice';
import {
  pushToast,
  setAddToPlaylistStation,
  setSharedCollectionPreview,
  setSharedStationPreview,
} from '../../redux/slices/uiSlice';
import { countryCodeToFlag, capitalizeWords } from '../../utils/formatters';
import { StationAvatar } from '../station/StationAvatar';

export function SharedModals() {
  const dispatch = useAppDispatch();
  const sharedStation = useAppSelector((s) => s.ui.sharedStationPreview);
  const sharedCollection = useAppSelector((s) => s.ui.sharedCollectionPreview);
  const addToPlaylistStation = useAppSelector((s) => s.ui.addToPlaylistStation);
  const favorites = useAppSelector((s) => s.library.favorites);
  const playlists = useAppSelector((s) => s.library.playlists);

  const [newPlaylistName, setNewPlaylistName] = useState('');

  const clearUrlParams = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('station');
    url.searchParams.delete('meta');
    url.searchParams.delete('collection');
    window.history.replaceState({}, '', url.pathname + url.search);
  };

  return (
    <>
      {/* Shared single station preview */}
      {sharedStation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shared-station-title"
        >
          <div className="sd-panel sd-fade-up w-full max-w-md rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-arc/30 bg-arc/12 px-2.5 py-1 text-[0.7rem] font-medium text-arc-bright">
                <Share2 className="h-3 w-3" />
                Shared Station
              </div>
              <button
                type="button"
                onClick={() => {
                  dispatch(setSharedStationPreview(null));
                  clearUrlParams();
                }}
                aria-label="Close preview"
                className="rounded-xl p-1.5 text-ink-muted hover:text-ink hover:bg-elevated/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-4">
              <StationAvatar
                name={sharedStation.name}
                favicon={sharedStation.favicon}
                size="lg"
              />
              <div className="min-w-0">
                <h2
                  id="shared-station-title"
                  className="font-display text-lg font-bold text-ink break-words"
                >
                  {sharedStation.name}
                </h2>
                <p className="mt-1 text-sm text-ink-secondary truncate">
                  {countryCodeToFlag(sharedStation.countrycode)}{' '}
                  {[sharedStation.state, sharedStation.country].filter(Boolean).join(', ') ||
                    'Global Radio'}
                </p>
                {sharedStation.language && (
                  <p className="mt-0.5 text-xs text-ink-muted">
                    {capitalizeWords(sharedStation.language.split(',')[0])}
                    {sharedStation.frequency ? ` • ${sharedStation.frequency}` : ''}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  void playerController.playStation(sharedStation);
                  dispatch(setSharedStationPreview(null));
                  clearUrlParams();
                }}
                className="sd-btn-primary flex-1 inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                Play Now
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch(addFavorite(sharedStation));
                  dispatch(
                    pushToast({
                      message: `Saved "${sharedStation.name}" to your library.`,
                      tone: 'success',
                    })
                  );
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-hairline-strong bg-elevated/60 px-4 py-2.5 text-sm font-medium text-ink hover:bg-frost/60 transition cursor-pointer"
              >
                <Heart
                  className={`h-4 w-4 ${
                    favorites.some((f) => f.stationuuid === sharedStation.stationuuid)
                      ? 'fill-rose-signal text-rose-signal'
                      : ''
                  }`}
                />
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shared collection preview */}
      {sharedCollection && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shared-collection-title"
        >
          <div className="sd-panel sd-fade-up w-full max-w-lg rounded-3xl p-5 sm:p-6 space-y-4 max-h-[85dvh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-accent/35 bg-violet-accent/15 px-2.5 py-1 text-[0.7rem] font-medium text-violet-200">
                  <Radio className="h-3 w-3" />
                  Shared Collection • {sharedCollection.stations.length} stations
                </div>
                <h2
                  id="shared-collection-title"
                  className="mt-2 font-display text-xl font-bold text-ink"
                >
                  {sharedCollection.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  dispatch(setSharedCollectionPreview(null));
                  clearUrlParams();
                }}
                aria-label="Close collection preview"
                className="rounded-xl p-1.5 text-ink-muted hover:text-ink hover:bg-elevated/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1 space-y-2 pr-1">
              {sharedCollection.stations.map((st) => (
                <div
                  key={st.stationuuid}
                  className="flex items-center gap-3 rounded-xl border border-hairline bg-graphite/60 p-2.5"
                >
                  <StationAvatar name={st.name} favicon={st.favicon} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink truncate">{st.name}</p>
                    <p className="text-xs text-ink-muted truncate">
                      {countryCodeToFlag(st.countrycode)} {st.country || 'Global'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void playerController.playStation(st, sharedCollection.stations)}
                    className="rounded-lg bg-elevated px-2.5 py-1.5 text-xs font-medium text-arc-bright hover:bg-frost transition cursor-pointer"
                  >
                    Play
                  </button>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-hairline">
              <button
                type="button"
                onClick={() => {
                  dispatch(addManyFavorites(sharedCollection.stations));
                  dispatch(
                    addPlaylist({
                      name: sharedCollection.title,
                      stationIds: sharedCollection.stations.map((s) => s.stationuuid),
                    })
                  );
                  dispatch(
                    pushToast({
                      message: `Imported "${sharedCollection.title}" to My Radio.`,
                      tone: 'success',
                    })
                  );
                  dispatch(setSharedCollectionPreview(null));
                  clearUrlParams();
                }}
                className="sd-btn-primary flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
              >
                Save All to My Radio
              </button>
              <button
                type="button"
                onClick={() => {
                  dispatch(setSharedCollectionPreview(null));
                  clearUrlParams();
                }}
                className="rounded-xl border border-hairline px-4 py-2.5 text-sm text-ink-secondary hover:bg-elevated/60 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add to playlist modal */}
      {addToPlaylistStation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-void/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-playlist-title"
        >
          <div className="sd-panel sd-fade-up w-full max-w-sm rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 id="add-playlist-title" className="font-display text-lg font-semibold text-ink">
                  Add to Playlist
                </h2>
                <p className="text-xs text-ink-muted truncate mt-0.5">
                  {addToPlaylistStation.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dispatch(setAddToPlaylistStation(null))}
                aria-label="Close"
                className="rounded-xl p-1.5 text-ink-muted hover:text-ink hover:bg-elevated/60 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Existing playlists */}
            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {playlists.length === 0 ? (
                <p className="text-xs text-ink-muted py-3 text-center">
                  No playlists yet. Create one below.
                </p>
              ) : (
                playlists.map((pl) => {
                  const included = pl.stationIds.includes(addToPlaylistStation.stationuuid);
                  return (
                    <button
                      key={pl.id}
                      type="button"
                      onClick={() => {
                        dispatch(
                          addStationToPlaylist({
                            playlistId: pl.id,
                            station: addToPlaylistStation,
                          })
                        );
                        dispatch(
                          pushToast({
                            message: included
                              ? `Already in "${pl.name}".`
                              : `Added to "${pl.name}".`,
                            tone: included ? 'info' : 'success',
                          })
                        );
                        dispatch(setAddToPlaylistStation(null));
                      }}
                      className="w-full flex items-center justify-between gap-2 rounded-xl border border-hairline bg-graphite/60 px-3 py-2.5 text-left text-sm hover:border-arc/35 transition cursor-pointer"
                    >
                      <span className="truncate text-ink">{pl.name}</span>
                      <span className="shrink-0 text-xs text-ink-muted flex items-center gap-1">
                        {included ? (
                          <Check className="h-4 w-4 text-emerald-signal" />
                        ) : (
                          `${pl.stationIds.length}`
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {/* Create new playlist inline */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = newPlaylistName.trim();
                if (!trimmed) return;
                dispatch(addFavorite(addToPlaylistStation));
                dispatch(
                  addPlaylist({
                    name: trimmed,
                    stationIds: [addToPlaylistStation.stationuuid],
                  })
                );
                dispatch(
                  pushToast({
                    message: `Created "${trimmed}" with this station.`,
                    tone: 'success',
                  })
                );
                setNewPlaylistName('');
                dispatch(setAddToPlaylistStation(null));
              }}
              className="flex items-center gap-2 pt-2 border-t border-hairline"
            >
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                maxLength={60}
                className="flex-1 min-w-0 rounded-xl border border-hairline bg-obsidian/80 px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-arc/50 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newPlaylistName.trim()}
                className="sd-btn-primary inline-flex items-center justify-center rounded-xl p-2.5 disabled:opacity-40 cursor-pointer"
                aria-label="Create playlist"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

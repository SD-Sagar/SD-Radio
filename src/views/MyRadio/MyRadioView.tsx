import { useRef, useState } from 'react';
import {
  Heart,
  Library,
  Clock,
  Plus,
  Trash2,
  Edit3,
  Check,
  Share2,
  Download,
  Upload,
  ArrowUp,
  ArrowDown,
  X,
} from 'lucide-react';
import { StationCard } from '../../components/station/StationCard';
import { sharingController } from '../../controllers/sharingController';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import {
  addPlaylist,
  clearRecent,
  deletePlaylist,
  importLibraryMerge,
  removeStationFromPlaylist,
  renamePlaylist,
  reorderFavorites,
  reorderPlaylistStations,
} from '../../redux/slices/librarySlice';
import { pushToast } from '../../redux/slices/uiSlice';
import { sharingService } from '../../services/sharingService';

type Tab = 'favorites' | 'playlists' | 'recent';

export function MyRadioView() {
  const dispatch = useAppDispatch();
  const favorites = useAppSelector((s) => s.library.favorites);
  const playlists = useAppSelector((s) => s.library.playlists);
  const recent = useAppSelector((s) => s.library.recent);

  const [tab, setTab] = useState<Tab>('favorites');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const json = sharingService.exportLibraryJson(favorites, playlists);
    sharingController.downloadBackup(json);
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const validated = sharingService.validateAndParseBackup(text);
      dispatch(importLibraryMerge(validated));
      dispatch(
        pushToast({
          message: `Imported ${validated.favorites.length} stations and ${validated.playlists.length} playlists.`,
          tone: 'success',
        })
      );
    } catch (err) {
      dispatch(
        pushToast({
          message: err instanceof Error ? err.message : 'Failed to import backup.',
          tone: 'error',
        })
      );
    }
  };

  const createNewPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlaylistName.trim();
    if (!trimmed) return;
    dispatch(addPlaylist({ name: trimmed }));
    setNewPlaylistName('');
    dispatch(pushToast({ message: `Created playlist "${trimmed}".`, tone: 'success' }));
  };

  const stationById = new Map(favorites.map((s) => [s.stationuuid, s]));

  return (
    <div className="space-y-6 sd-fade-up">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-arc-bright">
            <Library className="h-3.5 w-3.5" />
            Local Library
          </div>
          <h1 className="sd-heading-page font-bold text-ink">My Radio</h1>
          <p className="text-sm text-ink-secondary">
            Stored locally on this device with IndexedDB. No accounts or cloud database required.
          </p>
        </div>

        {/* Backup controls */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-graphite/70 px-3.5 py-2 text-xs font-medium text-ink hover:bg-elevated/70 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-arc-bright" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-graphite/70 px-3.5 py-2 text-xs font-medium text-ink hover:bg-elevated/70 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-violet-accent" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleImportFile(file);
              e.target.value = '';
            }}
          />
        </div>
      </header>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-hairline pb-3 overflow-x-auto sd-no-scrollbar">
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'favorites'
              ? 'bg-arc/20 text-arc-bright border border-arc/40'
              : 'text-ink-secondary hover:bg-elevated/50 border border-transparent'
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Favorites ({favorites.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('playlists')}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'playlists'
              ? 'bg-arc/20 text-arc-bright border border-arc/40'
              : 'text-ink-secondary hover:bg-elevated/50 border border-transparent'
          }`}
        >
          <Library className="h-3.5 w-3.5" />
          Playlists ({playlists.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('recent')}
          className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition cursor-pointer ${
            tab === 'recent'
              ? 'bg-arc/20 text-arc-bright border border-arc/40'
              : 'text-ink-secondary hover:bg-elevated/50 border border-transparent'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          Recent ({recent.length})
        </button>
      </div>

      {/* Favorites Tab */}
      {tab === 'favorites' && (
        <section className="space-y-4">
          {favorites.length > 0 && (
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-ink-muted">
                Use arrows to reorder your saved stations.
              </p>
              <button
                type="button"
                onClick={() => void sharingController.shareCollection('My SD-Radio Favorites', favorites)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-graphite/70 px-3 py-1.5 text-xs font-medium text-arc-bright hover:border-arc/40 cursor-pointer"
              >
                <Share2 className="h-3.5 w-3.5" />
                Share Collection
              </button>
            </div>
          )}

          {favorites.length === 0 ? (
            <div className="sd-panel-subtle rounded-2xl p-8 text-center space-y-2">
              <Heart className="h-7 w-7 text-ink-muted mx-auto" />
              <p className="font-display text-base font-semibold text-ink">No saved stations yet</p>
              <p className="text-xs text-ink-muted">
                Tap the heart icon on any station card to keep it here for quick tuning.
              </p>
            </div>
          ) : (
            <div className="sd-station-grid">
              {favorites.map((station, idx) => (
                <div key={station.stationuuid} className="space-y-1.5">
                  <StationCard station={station} queue={favorites} />
                  <div className="flex items-center justify-end gap-1 px-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() =>
                        dispatch(reorderFavorites({ fromIndex: idx, toIndex: idx - 1 }))
                      }
                      aria-label={`Move ${station.name} earlier`}
                      className="rounded-lg p-1 text-ink-muted hover:text-ink hover:bg-elevated/60 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === favorites.length - 1}
                      onClick={() =>
                        dispatch(reorderFavorites({ fromIndex: idx, toIndex: idx + 1 }))
                      }
                      aria-label={`Move ${station.name} later`}
                      className="rounded-lg p-1 text-ink-muted hover:text-ink hover:bg-elevated/60 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Playlists Tab */}
      {tab === 'playlists' && (
        <section className="space-y-5">
          <form onSubmit={createNewPlaylist} className="flex flex-col sm:flex-row gap-2.5 max-w-lg">
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name (e.g. Late Night Chill)…"
              maxLength={60}
              className="flex-1 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-arc/50 focus:outline-none min-h-[42px]"
            />
            <button
              type="submit"
              disabled={!newPlaylistName.trim()}
              className="sd-btn-primary inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-45 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create
            </button>
          </form>

          {playlists.length === 0 ? (
            <div className="sd-panel-subtle rounded-2xl p-8 text-center space-y-2">
              <Library className="h-7 w-7 text-ink-muted mx-auto" />
              <p className="font-display text-base font-semibold text-ink">No playlists yet</p>
              <p className="text-xs text-ink-muted">
                Group stations by mood, language, or time of day and share them with one link.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {playlists.map((pl) => {
                const plStations = pl.stationIds
                  .map((id) => stationById.get(id))
                  .filter((s): s is NonNullable<typeof s> => Boolean(s));

                return (
                  <div key={pl.id} className="sd-panel-subtle rounded-2xl p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {editingId === pl.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            dispatch(renamePlaylist({ id: pl.id, name: editingName }));
                            setEditingId(null);
                          }}
                          className="flex items-center gap-2 flex-1 min-w-[200px]"
                        >
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            autoFocus
                            className="flex-1 rounded-lg border border-arc/40 bg-obsidian/90 px-2.5 py-1.5 text-sm text-ink focus:outline-none"
                          />
                          <button
                            type="submit"
                            className="rounded-lg bg-arc/20 p-1.5 text-arc-bright cursor-pointer"
                            aria-label="Save name"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <div>
                          <h3 className="font-display text-base font-semibold text-ink">
                            {pl.name}
                          </h3>
                          <p className="text-xs text-ink-muted">
                            {plStations.length} station{plStations.length === 1 ? '' : 's'}
                          </p>
                        </div>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void sharingController.shareCollection(pl.name, plStations)}
                          aria-label={`Share ${pl.name}`}
                          className="rounded-lg p-2 text-ink-muted hover:text-arc-bright hover:bg-elevated/60 cursor-pointer"
                        >
                          <Share2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(pl.id);
                            setEditingName(pl.name);
                          }}
                          aria-label={`Rename ${pl.name}`}
                          className="rounded-lg p-2 text-ink-muted hover:text-ink hover:bg-elevated/60 cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            dispatch(deletePlaylist(pl.id));
                            dispatch(pushToast({ message: `Deleted "${pl.name}".`, tone: 'info' }));
                          }}
                          aria-label={`Delete ${pl.name}`}
                          className="rounded-lg p-2 text-ink-muted hover:text-rose-signal hover:bg-rose-signal/12 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {plStations.length === 0 ? (
                      <p className="text-xs text-ink-muted">
                        Empty playlist. Use the + icon on any station card to add stations here.
                      </p>
                    ) : (
                      <div className="sd-station-grid">
                        {plStations.map((st, idx) => (
                          <div key={st.stationuuid} className="space-y-1">
                            <StationCard station={st} queue={plStations} compact />
                            <div className="flex items-center justify-end gap-1 px-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  dispatch(
                                    reorderPlaylistStations({
                                      playlistId: pl.id,
                                      fromIndex: idx,
                                      toIndex: idx - 1,
                                    })
                                  )
                                }
                                aria-label="Move earlier"
                                className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === plStations.length - 1}
                                onClick={() =>
                                  dispatch(
                                    reorderPlaylistStations({
                                      playlistId: pl.id,
                                      fromIndex: idx,
                                      toIndex: idx + 1,
                                    })
                                  )
                                }
                                aria-label="Move later"
                                className="rounded p-1 text-ink-muted hover:text-ink disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  dispatch(
                                    removeStationFromPlaylist({
                                      playlistId: pl.id,
                                      stationId: st.stationuuid,
                                    })
                                  )
                                }
                                aria-label={`Remove ${st.name} from playlist`}
                                className="rounded p-1 text-ink-muted hover:text-rose-signal cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Recent Tab */}
      {tab === 'recent' && (
        <section className="space-y-4">
          {recent.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  dispatch(clearRecent());
                  dispatch(pushToast({ message: 'Cleared listening history.', tone: 'info' }));
                }}
                className="text-xs text-ink-muted hover:text-rose-signal cursor-pointer"
              >
                Clear history
              </button>
            </div>
          )}
          {recent.length === 0 ? (
            <div className="sd-panel-subtle rounded-2xl p-8 text-center space-y-2">
              <Clock className="h-7 w-7 text-ink-muted mx-auto" />
              <p className="font-display text-base font-semibold text-ink">No recent history</p>
              <p className="text-xs text-ink-muted">Stations you play will appear here automatically.</p>
            </div>
          ) : (
            <div className="sd-station-grid">
              {recent.map((entry) => (
                <StationCard
                  key={entry.station.stationuuid}
                  station={entry.station}
                  queue={recent.map((r) => r.station)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import { Settings, Trash2, Info, Smartphone } from 'lucide-react';
import { BrandLogo } from '../../components/common/BrandLogo';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { setPanelOpenDesktop } from '../../redux/slices/playerSlice';
import { updatePreferences } from '../../redux/slices/preferencesSlice';
import { pushToast } from '../../redux/slices/uiSlice';
import { radioBrowserService } from '../../services/radioBrowserService';

export function SettingsView() {
  const dispatch = useAppDispatch();
  const prefs = useAppSelector((s) => s.preferences);

  return (
    <div className="space-y-6 max-w-2xl sd-fade-up">
      <header className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-arc-bright">
          <Settings className="h-3.5 w-3.5" />
          Receiver Preferences
        </div>
        <h1 className="sd-heading-page font-bold text-ink">Settings</h1>
        <p className="text-sm text-ink-secondary">
          Customize how SD-Radio behaves on this device. All settings persist locally.
        </p>
      </header>

      {/* Brand Summary Card */}
      <section className="sd-panel rounded-2xl p-5 flex items-center justify-between gap-4">
        <BrandLogo showTagline />
        <span className="rounded-full border border-arc/30 bg-arc/10 px-3 py-1 font-mono text-[0.7rem] text-arc-bright">
          v1.0 PWA
        </span>
      </section>

      {/* Preferences */}
      <section className="sd-panel-subtle rounded-2xl divide-y divide-hairline">
        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-ink">Default Discovery Region</p>
            <p className="text-xs text-ink-muted">Choose what Home opens to first.</p>
          </div>
          <select
            value={prefs.defaultRegion}
            onChange={(e) =>
              dispatch(
                updatePreferences({ defaultRegion: e.target.value as 'IN' | 'WORLD' })
              )
            }
            aria-label="Default discovery region"
            className="rounded-xl border border-hairline bg-obsidian/85 px-3 py-2 text-xs text-ink focus:border-arc/50 focus:outline-none"
          >
            <option value="IN">India (Default)</option>
            <option value="WORLD">World</option>
          </select>
        </div>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-ink">Compact Station Cards</p>
            <p className="text-xs text-ink-muted">Show more stations per screen on small displays.</p>
          </div>
          <input
            type="checkbox"
            checked={prefs.compactCards}
            onChange={(e) => dispatch(updatePreferences({ compactCards: e.target.checked }))}
            className="h-4 w-4 accent-arc"
          />
        </label>

        <label className="flex items-center justify-between gap-4 p-4 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-ink">Desktop Receiver Panel</p>
            <p className="text-xs text-ink-muted">
              Keep the right-side station panel open on wide screens (1280px+).
            </p>
          </div>
          <input
            type="checkbox"
            checked={prefs.showExpandedPanelDesktop}
            onChange={(e) => {
              dispatch(updatePreferences({ showExpandedPanelDesktop: e.target.checked }));
              dispatch(setPanelOpenDesktop(e.target.checked));
            }}
            className="h-4 w-4 accent-arc"
          />
        </label>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <p className="text-sm font-medium text-ink">Directory API Cache</p>
            <p className="text-xs text-ink-muted">
              Clear cached station lists to force fresh directory results.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              radioBrowserService.clearCache();
              dispatch(pushToast({ message: 'Cleared API response cache.', tone: 'success' }));
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-hairline-strong bg-graphite/70 px-3.5 py-2 text-xs font-medium text-ink hover:bg-elevated/70 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5 text-amber-signal" />
            Clear Cache
          </button>
        </div>
      </section>

      {/* Install & Platform Limitations */}
      <section className="sd-panel-subtle rounded-2xl p-4 space-y-3 text-xs text-ink-secondary leading-relaxed">
        <div className="flex items-center gap-2 font-display text-sm font-semibold text-ink">
          <Smartphone className="h-4 w-4 text-arc-bright" />
          Install &amp; Background Playback Notes
        </div>
        <p>
          On Android Chrome, Edge, or desktop Chromium, use the <strong>Install App</strong> button
          or browser menu to add SD-Radio as a standalone app. On iOS Safari, tap{' '}
          <strong>Share → Add to Home Screen</strong>.
        </p>
        <p className="flex items-start gap-2 text-ink-muted">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-arc-bright" />
          <span>
            Playback continues when switching routes or minimizing wherever your OS and browser
            permit. On HTTPS hosting (such as Vercel), browsers block legacy insecure{' '}
            <code>http://</code> audio streams; those stations will show a clear notice.
          </span>
        </p>
      </section>
    </div>
  );
}

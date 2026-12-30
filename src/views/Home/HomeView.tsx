import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe, MapPin, Radio, Sparkles, Clock } from 'lucide-react';
import { CategoryChips } from '../../components/filters/CategoryChips';
import { SearchBar } from '../../components/search/SearchBar';
import { StationBrowserSection } from '../../components/discovery/StationBrowserSection';
import { StationCard } from '../../components/station/StationCard';
import { DISCOVERY_CATEGORIES } from '../../constants/radio';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppSelector } from '../../hooks/useStore';

export function HomeView() {
  const recent = useAppSelector((s) => s.library.recent);
  const favorites = useAppSelector((s) => s.library.favorites);
  const defaultRegion = useAppSelector((s) => s.preferences.defaultRegion);

  const [region, setRegion] = useState<'IN' | 'WORLD'>(defaultRegion);
  const [search, setSearch] = useState('');
  const [categoryTag, setCategoryTag] = useState('');
  const debouncedSearch = useDebounce(search, 380);

  return (
    <div className="space-y-7 sm:space-y-8 sd-fade-up">
      {/* Hero Receiver Banner */}
      <section className="sd-panel relative overflow-hidden rounded-3xl p-5 sm:p-7 lg:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-arc/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-12 h-64 w-64 rounded-full bg-violet-accent/15 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-arc/30 bg-arc/10 px-3 py-1 text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-arc-bright">
              <Sparkles className="h-3 w-3" />
              Live Global Receiver
            </div>
            <h1 className="sd-heading-hero font-bold text-ink">
              <span className="sd-text-gradient">Tune Into The World.</span>
            </h1>
            <p className="text-sm sm:text-[0.95rem] text-ink-secondary leading-relaxed max-w-xl">
              Discover live broadcasts from India and across every continent. No sign-ups, no
              subscriptions — just open the dial, press play, and save your favorites locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/dial"
              className="sd-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              <Radio className="h-4 w-4" />
              Open FM Dial
            </Link>
            <Link
              to="/countries"
              className="inline-flex items-center gap-2 rounded-xl border border-hairline-strong bg-graphite/70 px-4 py-2.5 text-sm font-medium text-ink hover:bg-elevated/70 transition"
            >
              <Globe className="h-4 w-4 text-arc-bright" />
              Explore Countries
            </Link>
          </div>
        </div>

        {/* Integrated quick search & region toggle */}
        <div className="relative mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder={
              region === 'IN'
                ? 'Search Indian stations (e.g. Vividh Bharati, Mirchi, AIR)…'
                : 'Search stations worldwide…'
            }
            className="flex-1"
          />
          <div className="inline-flex rounded-xl border border-hairline bg-obsidian/70 p-1 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setRegion('IN')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                region === 'IN'
                  ? 'bg-gradient-to-r from-arc/28 to-indigo-accent/28 text-ink border border-arc/35'
                  : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" />
              India
            </button>
            <button
              type="button"
              onClick={() => setRegion('WORLD')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                region === 'WORLD'
                  ? 'bg-gradient-to-r from-arc/28 to-indigo-accent/28 text-ink border border-arc/35'
                  : 'text-ink-muted hover:text-ink-secondary'
              }`}
            >
              <Globe className="h-3.5 w-3.5" />
              World
            </button>
          </div>
        </div>
      </section>

      {/* Recent listening strip */}
      {recent.length > 0 && !debouncedSearch && !categoryTag && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Clock className="h-4 w-4 text-arc-bright" />
              Recently Played
            </h2>
            <Link
              to="/my-radio"
              className="inline-flex items-center gap-1 text-xs font-medium text-arc-bright hover:underline"
            >
              My Radio
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="sd-station-grid">
            {recent.slice(0, 4).map((entry) => (
              <StationCard
                key={entry.station.stationuuid}
                station={entry.station}
                queue={recent.map((r) => r.station)}
                compact
              />
            ))}
          </div>
        </section>
      )}

      {/* Main Live Directory Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">
              {region === 'IN' ? '🇮🇳 Featured in India' : '🌍 Popular Worldwide'}
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              {favorites.length > 0
                ? `${favorites.length} station${favorites.length === 1 ? '' : 's'} saved in your local library.`
                : 'Live directory powered by Radio Browser.'}
            </p>
          </div>
          <Link
            to={region === 'IN' ? '/india' : '/world'}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-arc-bright hover:underline self-start sm:self-auto"
          >
            {region === 'IN' ? 'Open India filters' : 'Open World explorer'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <CategoryChips
          options={DISCOVERY_CATEGORIES.slice(0, 9)}
          selectedTag={categoryTag}
          onSelect={setCategoryTag}
        />

        <StationBrowserSection
          query={{
            countrycode: region === 'IN' ? 'IN' : undefined,
            name: debouncedSearch || undefined,
            tag: categoryTag || undefined,
            order: debouncedSearch ? 'clickcount' : 'votes',
            reverse: true,
          }}
          pageSize={16}
          onResetFilters={() => {
            setSearch('');
            setCategoryTag('');
          }}
        />
      </section>
    </div>
  );
}

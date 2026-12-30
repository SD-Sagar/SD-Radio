import { useEffect, useState } from 'react';
import { Globe, RotateCcw, Clock } from 'lucide-react';
import { StationBrowserSection } from '../../components/discovery/StationBrowserSection';
import { CategoryChips } from '../../components/filters/CategoryChips';
import { SearchBar } from '../../components/search/SearchBar';
import { DISCOVERY_CATEGORIES, POPULAR_COUNTRIES } from '../../constants/radio';
import { useDebounce } from '../../hooks/useDebounce';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import type { LanguageInfo } from '../../models/stationModel';
import { recordExploredCountry } from '../../redux/slices/preferencesSlice';
import { radioBrowserService } from '../../services/radioBrowserService';
import { capitalizeWords, countryCodeToFlag } from '../../utils/formatters';

export function WorldView() {
  const dispatch = useAppDispatch();
  const exploredCountries = useAppSelector((s) => s.preferences.exploredCountries);

  const [search, setSearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [sortBy, setSortBy] = useState<'votes' | 'clickcount' | 'clicktrend'>('clickcount');
  const [languages, setLanguages] = useState<LanguageInfo[]>([]);

  const debouncedSearch = useDebounce(search, 380);

  useEffect(() => {
    const controller = new AbortController();
    void radioBrowserService
      .getLanguages(70, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) setLanguages(list);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  const pickCountry = (code: string, name: string) => {
    if (selectedCountry === code) {
      setSelectedCountry('');
      return;
    }
    setSelectedCountry(code);
    dispatch(recordExploredCountry({ code, name }));
  };

  const hasFilters = Boolean(search || selectedCountry || selectedCategory || selectedLanguage);

  const resetFilters = () => {
    setSearch('');
    setSelectedCountry('');
    setSelectedCategory('');
    setSelectedLanguage('');
  };

  return (
    <div className="space-y-6 sd-fade-up">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-arc-bright">
            <Globe className="h-3.5 w-3.5" />
            International Directory
          </div>
          <h1 className="sd-heading-page font-bold text-ink">World Radio</h1>
          <p className="text-sm text-ink-secondary">
            Explore live radio stations from every country, language, and genre on Earth.
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-hairline-strong bg-graphite/70 px-3.5 py-2 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        )}
      </header>

      {/* Popular Countries Quick Strip */}
      <section className="space-y-2.5">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-ink-muted">
          Popular Countries
        </p>
        <div className="flex items-center gap-2 overflow-x-auto sd-no-scrollbar pb-1">
          {POPULAR_COUNTRIES.map((c) => {
            const active = selectedCountry === c.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => pickCountry(c.code, c.name)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'border-arc/45 bg-arc/20 text-arc-bright'
                    : 'border-hairline bg-graphite/60 text-ink-secondary hover:border-hairline-strong hover:text-ink'
                }`}
              >
                <span aria-hidden="true">{countryCodeToFlag(c.code)}</span>
                <span>{c.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently explored countries */}
      {exploredCountries.length > 0 && (
        <section className="space-y-2">
          <p className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-ink-muted">
            <Clock className="h-3 w-3" />
            Recently Explored
          </p>
          <div className="flex items-center gap-2 overflow-x-auto sd-no-scrollbar">
            {exploredCountries.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => pickCountry(c.code, c.name)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition cursor-pointer ${
                  selectedCountry === c.code
                    ? 'border-violet-accent/45 bg-violet-accent/20 text-ink'
                    : 'border-hairline bg-obsidian/65 text-ink-muted hover:text-ink-secondary'
                }`}
              >
                <span aria-hidden="true">{countryCodeToFlag(c.code)}</span>
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Search + Language + Sort */}
      <section className="sd-panel-subtle rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search global radio stations…"
            className="md:col-span-6"
          />
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by language"
            className="md:col-span-3 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink focus:border-arc/50 focus:outline-none min-h-[42px]"
          >
            <option value="">All Languages</option>
            {languages.map((l) => (
              <option key={l.name} value={l.name.toLowerCase()}>
                {capitalizeWords(l.name)}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'votes' | 'clickcount' | 'clicktrend')
            }
            aria-label="Sort stations"
            className="md:col-span-3 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink focus:border-arc/50 focus:outline-none min-h-[42px]"
          >
            <option value="clickcount">Most Listened</option>
            <option value="votes">Highest Voted</option>
            <option value="clicktrend">Trending Now</option>
          </select>
        </div>

        <CategoryChips
          options={DISCOVERY_CATEGORIES}
          selectedTag={selectedCategory}
          onSelect={setSelectedCategory}
        />
      </section>

      <StationBrowserSection
        query={{
          countrycode: selectedCountry || undefined,
          language: selectedLanguage || undefined,
          tag: selectedCategory || undefined,
          name: debouncedSearch || undefined,
          order: sortBy,
          reverse: true,
        }}
        pageSize={24}
        onResetFilters={resetFilters}
      />
    </div>
  );
}

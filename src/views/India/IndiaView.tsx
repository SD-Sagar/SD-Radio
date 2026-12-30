import { useEffect, useMemo, useState } from 'react';
import { MapPin, Info, RotateCcw } from 'lucide-react';
import { StationBrowserSection } from '../../components/discovery/StationBrowserSection';
import { CategoryChips } from '../../components/filters/CategoryChips';
import { SearchBar } from '../../components/search/SearchBar';
import { DISCOVERY_CATEGORIES, INDIA_PRIORITY_STATES } from '../../constants/radio';
import { useDebounce } from '../../hooks/useDebounce';
import type { LanguageInfo, StateInfo } from '../../models/stationModel';
import { radioBrowserService } from '../../services/radioBrowserService';
import { capitalizeWords } from '../../utils/formatters';

export function IndiaView() {
  const [search, setSearch] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [sortBy, setSortBy] = useState<'votes' | 'clickcount' | 'name'>('votes');

  const [states, setStates] = useState<StateInfo[]>([]);
  const [statesNote, setStatesNote] = useState<string | null>(null);
  const [languages, setLanguages] = useState<LanguageInfo[]>([]);

  const debouncedSearch = useDebounce(search, 380);

  useEffect(() => {
    const controller = new AbortController();
    void radioBrowserService
      .getStates('India', controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setStates(list);
        if (list.length === 0) {
          setStatesNote(
            'State-level metadata is currently unavailable from the directory. Showing all-India stations.'
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatesNote(
            'Could not load state metadata right now. You can still browse and search all Indian stations.'
          );
        }
      });

    void radioBrowserService
      .getLanguages(80, controller.signal)
      .then((list) => {
        if (!controller.signal.aborted) {
          setLanguages(list);
        }
      })
      .catch(() => {
        // Non-blocking
      });

    return () => controller.abort();
  }, []);

  const orderedStates = useMemo(() => {
    if (states.length === 0) return [];
    const priorityMap = new Map<string, number>();
    INDIA_PRIORITY_STATES.forEach((s, i) => priorityMap.set(s.toLowerCase(), i));
    return [...states].sort((a, b) => {
      const pa = priorityMap.get(a.name.toLowerCase()) ?? 999;
      const pb = priorityMap.get(b.name.toLowerCase()) ?? 999;
      if (pa !== pb) return pa - pb;
      return b.stationcount - a.stationcount;
    });
  }, [states]);

  const hasActiveFilters = Boolean(
    search || selectedState || selectedCategory || selectedLanguage
  );

  const resetFilters = () => {
    setSearch('');
    setSelectedState('');
    setSelectedCategory('');
    setSelectedLanguage('');
    setSortBy('votes');
  };

  return (
    <div className="space-y-6 sd-fade-up">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-arc-bright">
            <MapPin className="h-3.5 w-3.5" />
            Default Region
          </div>
          <h1 className="sd-heading-page font-bold text-ink">India Radio Directory</h1>
          <p className="text-sm text-ink-secondary">
            Browse All India or narrow by state, category, and language. No filter required.
          </p>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-hairline-strong bg-graphite/70 px-3.5 py-2 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset filters
          </button>
        )}
      </header>

      {/* Filter Panel */}
      <section className="sd-panel-subtle rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search Indian station name…"
            className="md:col-span-5"
          />

          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            aria-label="Filter by Indian state"
            className="md:col-span-3 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink focus:border-arc/50 focus:outline-none min-h-[42px]"
          >
            <option value="">All India (All States)</option>
            {orderedStates.map((st) => (
              <option key={st.name} value={st.name}>
                {st.name} ({st.stationcount})
              </option>
            ))}
          </select>

          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by language"
            className="md:col-span-2 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink focus:border-arc/50 focus:outline-none min-h-[42px]"
          >
            <option value="">All Languages</option>
            {languages.map((lang) => (
              <option key={lang.name} value={lang.name.toLowerCase()}>
                {capitalizeWords(lang.name)}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'votes' | 'clickcount' | 'name')}
            aria-label="Sort stations"
            className="md:col-span-2 rounded-xl border border-hairline bg-obsidian/80 px-3.5 py-2.5 text-sm text-ink focus:border-arc/50 focus:outline-none min-h-[42px]"
          >
            <option value="votes">Top Voted</option>
            <option value="clickcount">Most Played</option>
            <option value="name">Name (A–Z)</option>
          </select>
        </div>

        <CategoryChips
          options={DISCOVERY_CATEGORIES}
          selectedTag={selectedCategory}
          onSelect={setSelectedCategory}
        />

        {statesNote && (
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Info className="h-3.5 w-3.5 shrink-0 text-arc-bright" />
            <span>{statesNote}</span>
          </p>
        )}
      </section>

      {/* Station results */}
      <StationBrowserSection
        heading={
          selectedState
            ? `${selectedState} Stations`
            : selectedCategory
            ? `India • ${capitalizeWords(selectedCategory)}`
            : 'All India Stations'
        }
        query={{
          countrycode: 'IN',
          state: selectedState || undefined,
          tag: selectedCategory || undefined,
          language: selectedLanguage || undefined,
          name: debouncedSearch || undefined,
          order: sortBy,
          reverse: sortBy !== 'name',
        }}
        pageSize={24}
        emptyMessage="No Indian stations matched those filters."
        emptyHint="Some broadcasters do not tag their state or language in the public directory. Try choosing 'All India' or clearing the language filter."
        onResetFilters={resetFilters}
      />
    </div>
  );
}

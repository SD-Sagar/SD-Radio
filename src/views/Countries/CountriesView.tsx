import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Flag, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { StationBrowserSection } from '../../components/discovery/StationBrowserSection';
import { CategoryChips } from '../../components/filters/CategoryChips';
import { SearchBar } from '../../components/search/SearchBar';
import { DISCOVERY_CATEGORIES } from '../../constants/radio';
import { useAppDispatch } from '../../hooks/useStore';
import type { CountryInfo } from '../../models/stationModel';
import { recordExploredCountry } from '../../redux/slices/preferencesSlice';
import { radioBrowserService } from '../../services/radioBrowserService';
import { countryCodeToFlag, formatCompactNumber } from '../../utils/formatters';

export function CountriesView() {
  const dispatch = useAppDispatch();
  const [countries, setCountries] = useState<CountryInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState<CountryInfo | null>(null);
  const [categoryTag, setCategoryTag] = useState('');
  const [stationSearch, setStationSearch] = useState('');

  const loadCountries = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await radioBrowserService.getCountries();
      setCountries(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load countries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCountries();
  }, []);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.iso_3166_1.toLowerCase().includes(q)
    );
  }, [countries, search]);

  if (selectedCountry) {
    return (
      <div className="space-y-6 sd-fade-up">
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCountry(null);
              setCategoryTag('');
              setStationSearch('');
            }}
            className="inline-flex items-center gap-1.5 self-start rounded-xl border border-hairline bg-graphite/70 px-3 py-1.5 text-xs font-medium text-ink-secondary hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Countries
          </button>

          <header className="flex items-center gap-3.5">
            <span className="text-3xl sm:text-4xl" aria-hidden="true">
              {countryCodeToFlag(selectedCountry.iso_3166_1)}
            </span>
            <div>
              <h1 className="sd-heading-page font-bold text-ink">{selectedCountry.name}</h1>
              <p className="text-sm text-ink-muted">
                {selectedCountry.stationcount.toLocaleString()} stations in directory
              </p>
            </div>
          </header>
        </div>

        <section className="sd-panel-subtle rounded-2xl p-4 space-y-4">
          <SearchBar
            value={stationSearch}
            onChange={setStationSearch}
            placeholder={`Search stations in ${selectedCountry.name}…`}
          />
          <CategoryChips
            options={DISCOVERY_CATEGORIES}
            selectedTag={categoryTag}
            onSelect={setCategoryTag}
          />
        </section>

        <StationBrowserSection
          query={{
            countrycode: selectedCountry.iso_3166_1,
            tag: categoryTag || undefined,
            name: stationSearch.trim() || undefined,
            order: 'votes',
            reverse: true,
          }}
          pageSize={24}
          onResetFilters={() => {
            setCategoryTag('');
            setStationSearch('');
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6 sd-fade-up">
      <header className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-arc-bright">
          <Flag className="h-3.5 w-3.5" />
          Global Browser
        </div>
        <h1 className="sd-heading-page font-bold text-ink">Countries</h1>
        <p className="text-sm text-ink-secondary">
          Choose any country to tune directly into its live radio directory.
        </p>
      </header>

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Filter countries by name or ISO code…"
        className="max-w-md"
      />

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink-muted">
          <Loader2 className="h-5 w-5 animate-spin text-arc-bright" />
          Loading world directory…
        </div>
      ) : error ? (
        <div className="sd-panel-subtle rounded-2xl p-6 text-center space-y-3">
          <AlertCircle className="h-7 w-7 text-rose-signal mx-auto" />
          <p className="text-sm text-ink-secondary">{error}</p>
          <button
            type="button"
            onClick={() => void loadCountries()}
            className="sd-btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : (
        <div className="sd-country-grid">
          {filteredCountries.slice(0, 180).map((country) => (
            <button
              key={country.iso_3166_1}
              type="button"
              onClick={() => {
                setSelectedCountry(country);
                dispatch(
                  recordExploredCountry({
                    code: country.iso_3166_1,
                    name: country.name,
                  })
                );
              }}
              className="sd-panel-interactive flex items-center gap-3 rounded-2xl p-3.5 text-left cursor-pointer"
            >
              <span className="text-2xl shrink-0" aria-hidden="true">
                {countryCodeToFlag(country.iso_3166_1)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-semibold text-ink truncate">
                  {country.name}
                </p>
                <p className="text-[0.7rem] font-mono text-ink-muted">
                  {formatCompactNumber(country.stationcount)} stations
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

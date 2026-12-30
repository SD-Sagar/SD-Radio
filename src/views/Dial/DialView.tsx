import { useEffect, useMemo, useState } from 'react';
import { Radio, Info, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { StationCard } from '../../components/station/StationCard';
import { getFmBandSpec } from '../../constants/radio';
import type { RadioStation } from '../../models/stationModel';
import { radioBrowserService } from '../../services/radioBrowserService';

const REGION_OPTIONS = [
  { code: 'IN', label: 'India' },
  { code: 'WORLD', label: 'World' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'JP', label: 'Japan' },
] as const;

export function DialView() {
  const [regionCode, setRegionCode] = useState<string>('IN');
  const spec = getFmBandSpec(regionCode);

  const [frequency, setFrequency] = useState<number>(98.3);
  const [manualInput, setManualInput] = useState<string>('98.3');
  const [mappedStations, setMappedStations] = useState<RadioStation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Clamp frequency when switching region band
  useEffect(() => {
    const nextFreq =
      regionCode === 'IN'
        ? 98.3
        : regionCode === 'JP'
        ? 81.3
        : regionCode === 'US'
        ? 99.5
        : 95.0;
    const clamped = Math.max(spec.min, Math.min(spec.max, nextFreq));
    setFrequency(clamped);
    setManualInput(clamped.toFixed(1));
  }, [regionCode, spec.min, spec.max]);

  // Fetch stations with explicitly declared frequencies for this region
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    void radioBrowserService
      .searchStations(
        {
          countrycode: regionCode === 'WORLD' ? undefined : regionCode,
          name: 'FM',
          limit: 100,
          order: 'votes',
          reverse: true,
        },
        controller.signal
      )
      .then((list) => {
        if (controller.signal.aborted) return;
        const verified = list.filter((s) => Boolean(s.frequency));
        setMappedStations(verified);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMappedStations([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [regionCode]);

  const availableFrequencies = useMemo(() => {
    const set = new Set<number>();
    for (const s of mappedStations) {
      if (!s.frequency) continue;
      const match = s.frequency.match(/^(\d+(?:\.\d+)?)/);
      if (match) {
        const val = parseFloat(match[1]);
        if (val >= spec.min && val <= spec.max) {
          set.add(Number(val.toFixed(1)));
        }
      }
    }
    return Array.from(set).sort((a, b) => a - b);
  }, [mappedStations, spec.min, spec.max]);

  const matchingStations = useMemo(() => {
    const target = frequency.toFixed(1);
    return mappedStations.filter((s) => {
      if (!s.frequency) return false;
      const match = s.frequency.match(/^(\d+(?:\.\d+)?)/);
      return match && parseFloat(match[1]).toFixed(1) === target;
    });
  }, [mappedStations, frequency]);

  const nudge = (delta: number) => {
    const next = Number(
      Math.max(spec.min, Math.min(spec.max, frequency + delta)).toFixed(1)
    );
    setFrequency(next);
    setManualInput(next.toFixed(1));
  };

  const applyManual = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(manualInput);
    if (!Number.isFinite(parsed)) return;
    const clamped = Number(Math.max(spec.min, Math.min(spec.max, parsed)).toFixed(1));
    setFrequency(clamped);
    setManualInput(clamped.toFixed(1));
  };

  const percent = ((frequency - spec.min) / (spec.max - spec.min)) * 100;

  return (
    <div className="space-y-6 sd-fade-up">
      <header className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-champagne">
          <Radio className="h-3.5 w-3.5" />
          Optional Manual Tuning
        </div>
        <h1 className="sd-heading-page font-bold text-ink">FM Frequency Dial</h1>
        <p className="text-sm text-ink-secondary">
          Tune manually across regional FM bands. Displays only stations whose metadata explicitly
          lists a verified broadcast frequency.
        </p>
      </header>

      {/* Region band tabs */}
      <div className="flex items-center gap-2 overflow-x-auto sd-no-scrollbar">
        {REGION_OPTIONS.map((r) => (
          <button
            key={r.code}
            type="button"
            onClick={() => setRegionCode(r.code)}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition cursor-pointer ${
              regionCode === r.code
                ? 'border-champagne/45 bg-champagne/15 text-champagne'
                : 'border-hairline bg-graphite/60 text-ink-secondary hover:text-ink'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Futuristic Digital Tuner Hardware Unit */}
      <section className="sd-panel rounded-3xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[0.68rem] uppercase tracking-[0.18em] text-ink-muted">
              {spec.label}
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-4xl sm:text-5xl font-bold tracking-tight sd-text-gradient tabular-nums">
                {frequency.toFixed(1)}
              </span>
              <span className="font-mono text-sm text-champagne">{spec.unit}</span>
            </div>
          </div>

          <form onSubmit={applyManual} className="flex items-center gap-2 self-start sm:self-auto">
            <input
              type="number"
              step={spec.step}
              min={spec.min}
              max={spec.max}
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              aria-label="Enter FM frequency"
              className="w-24 rounded-xl border border-hairline-strong bg-obsidian/90 px-3 py-2 font-mono text-sm text-ink focus:border-arc/50 focus:outline-none"
            />
            <button
              type="submit"
              className="sd-btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Tune
            </button>
          </form>
        </div>

        {/* Visual Scale Track */}
        <div className="space-y-3">
          <div className="relative h-14 rounded-2xl border border-hairline bg-obsidian/80 overflow-hidden px-3 flex items-center">
            {/* Frequency tick marks */}
            <div className="absolute inset-x-3 flex justify-between items-end h-8 bottom-1 pointer-events-none">
              {Array.from({ length: 21 }).map((_, idx) => (
                <span
                  key={idx}
                  className={`w-[1.5px] rounded-full ${
                    idx % 5 === 0 ? 'h-6 bg-ink-muted/65' : 'h-3 bg-ink-muted/28'
                  }`}
                />
              ))}
            </div>

            {/* Verified station markers */}
            {availableFrequencies.map((f) => {
              const left = ((f - spec.min) / (spec.max - spec.min)) * 100;
              return (
                <button
                  key={f}
                  type="button"
                  title={`Jump to ${f.toFixed(1)} ${spec.unit}`}
                  onClick={() => {
                    setFrequency(f);
                    setManualInput(f.toFixed(1));
                  }}
                  style={{ left: `${left}%` }}
                  className="absolute top-1.5 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-arc-bright/85 shadow-[0_0_8px_rgba(125,211,252,0.9)] cursor-pointer hover:scale-125 transition"
                  aria-label={`Jump to ${f.toFixed(1)} MHz`}
                />
              );
            })}

            {/* Tuner needle */}
            <div
              aria-hidden="true"
              style={{ left: `calc(${percent}% + 0px)` }}
              className="pointer-events-none absolute top-0 bottom-0 w-[2.5px] -translate-x-1/2 bg-gradient-to-b from-champagne via-rose-signal to-arc-bright shadow-[0_0_12px_rgba(227,218,200,0.8)] transition-[left] duration-150"
            />
          </div>

          {/* Slider + Nudge buttons */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => nudge(-spec.step)}
              aria-label="Step frequency down"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={frequency}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setFrequency(v);
                setManualInput(v.toFixed(1));
              }}
              aria-label="Tune FM frequency"
              className="sd-slider flex-1"
            />
            <button
              type="button"
              onClick={() => nudge(spec.step)}
              aria-label="Step frequency up"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-hairline bg-graphite/70 text-ink-secondary hover:text-ink cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="flex items-start gap-2 text-xs text-ink-muted leading-relaxed">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-arc-bright" />
          <span>{spec.note}</span>
        </p>
      </section>

      {/* Mapped Frequencies Chips */}
      {availableFrequencies.length > 0 && (
        <section className="space-y-2.5">
          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.15em] text-ink-muted">
            Verified Mapped Frequencies ({availableFrequencies.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {availableFrequencies.slice(0, 24).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setFrequency(f);
                  setManualInput(f.toFixed(1));
                }}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs transition cursor-pointer ${
                  f.toFixed(1) === frequency.toFixed(1)
                    ? 'border-champagne/50 bg-champagne/20 text-champagne'
                    : 'border-hairline bg-graphite/60 text-ink-secondary hover:border-arc/40 hover:text-ink'
                }`}
              >
                {f.toFixed(1)}
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Results at current frequency */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          Signal at {frequency.toFixed(1)} {spec.unit}
        </h2>
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-arc-bright" />
            Scanning verified directory frequencies…
          </div>
        ) : matchingStations.length > 0 ? (
          <div className="sd-station-grid">
            {matchingStations.map((st) => (
              <StationCard key={st.stationuuid} station={st} queue={matchingStations} />
            ))}
          </div>
        ) : (
          <div className="sd-panel-subtle rounded-2xl p-6 text-center space-y-2">
            <p className="font-display text-base font-semibold text-ink">
              No station mapped to {frequency.toFixed(1)} {spec.unit}
            </p>
            <p className="text-xs text-ink-muted max-w-md mx-auto">
              Tap one of the luminous dots on the dial scale or frequency chips above to jump to a
              verified broadcast frequency.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

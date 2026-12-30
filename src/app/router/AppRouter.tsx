import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { HomeView } from '../../views/Home/HomeView';

const IndiaView = lazy(() =>
  import('../../views/India/IndiaView').then((m) => ({ default: m.IndiaView }))
);
const WorldView = lazy(() =>
  import('../../views/World/WorldView').then((m) => ({ default: m.WorldView }))
);
const CountriesView = lazy(() =>
  import('../../views/Countries/CountriesView').then((m) => ({ default: m.CountriesView }))
);
const MyRadioView = lazy(() =>
  import('../../views/MyRadio/MyRadioView').then((m) => ({ default: m.MyRadioView }))
);
const DialView = lazy(() =>
  import('../../views/Dial/DialView').then((m) => ({ default: m.DialView }))
);
const SettingsView = lazy(() =>
  import('../../views/Settings/SettingsView').then((m) => ({ default: m.SettingsView }))
);

function RouteLoader() {
  return (
    <div className="flex items-center justify-center py-20 text-sm text-ink-muted gap-2">
      <Loader2 className="h-5 w-5 animate-spin text-arc-bright" />
      <span>Tuning receiver…</span>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <AppShell>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<HomeView />} />
            <Route path="/india" element={<IndiaView />} />
            <Route path="/world" element={<WorldView />} />
            <Route path="/countries" element={<CountriesView />} />
            <Route path="/my-radio" element={<MyRadioView />} />
            <Route path="/dial" element={<DialView />} />
            <Route path="/settings" element={<SettingsView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppShell>
    </BrowserRouter>
  );
}

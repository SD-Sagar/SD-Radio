import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { WifiOff, Radio, Settings, Download } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { pushToast } from '../../redux/slices/uiSlice';
import { BrandLogo } from '../common/BrandLogo';
import { SharedModals } from '../feedback/SharedModals';
import { ToastContainer } from '../feedback/ToastContainer';
import { MobileBottomNav } from '../navigation/MobileBottomNav';
import { Sidebar } from '../navigation/Sidebar';
import { DesktopPlayerPanel } from '../player/DesktopPlayerPanel';
import { ExpandedPlayerSheet } from '../player/ExpandedPlayerSheet';
import { MiniPlayerBar } from '../player/MiniPlayerBar';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const isOnline = useAppSelector((s) => s.ui.isOnline);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const installedHandler = () => {
      setDeferredPrompt(null);
      dispatch(pushToast({ message: 'SD-Radio installed successfully!', tone: 'success' }));
    };
    window.addEventListener('beforeinstallprompt', handler);
    window.addEventListener('appinstalled', installedHandler);
    return () => {
      window.removeEventListener('beforeinstallprompt', handler);
      window.removeEventListener('appinstalled', installedHandler);
    };
  }, [dispatch]);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <div className="relative min-h-dvh flex w-full text-ink sd-backdrop-grid">
      {/* Desktop / laptop sidebar */}
      <Sidebar canInstall={Boolean(deferredPrompt)} onInstall={handleInstall} />

      {/* Center column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile & tablet compact header */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-hairline bg-obsidian/88 backdrop-blur-xl sd-safe-top">
          <div className="flex items-center justify-between gap-2 px-3 sm:px-4 h-14">
            <NavLink to="/" className="min-w-0">
              <BrandLogo />
            </NavLink>
            <div className="flex items-center gap-1 shrink-0">
              {deferredPrompt && (
                <button
                  type="button"
                  onClick={handleInstall}
                  aria-label="Install SD-Radio"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-arc-bright bg-arc/12 border border-arc/30 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                </button>
              )}
              <NavLink
                to="/dial"
                aria-label="FM Dial"
                className={({ isActive }) =>
                  `inline-flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    isActive
                      ? 'bg-arc/20 text-arc-bright border border-arc/35'
                      : 'text-ink-secondary hover:bg-elevated/60 hover:text-ink'
                  }`
                }
              >
                <Radio className="h-4 w-4" />
              </NavLink>
              <NavLink
                to="/settings"
                aria-label="Settings"
                className={({ isActive }) =>
                  `inline-flex h-9 w-9 items-center justify-center rounded-xl transition ${
                    isActive
                      ? 'bg-arc/20 text-arc-bright border border-arc/35'
                      : 'text-ink-secondary hover:bg-elevated/60 hover:text-ink'
                  }`
                }
              >
                <Settings className="h-4 w-4" />
              </NavLink>
            </div>
          </div>
        </header>

        {/* Offline banner */}
        {!isOnline && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 border-b border-amber-signal/30 bg-amber-signal/12 px-4 py-2 text-xs text-amber-signal"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              Offline mode — live streaming paused, your local My Radio library is still accessible.
            </span>
          </div>
        )}

        {/* Main view area — scales smoothly from 280px to 4K */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-7 py-4 sm:py-6 sd-main-bottom-pad">
          {children}
        </main>
      </div>

      {/* Optional right receiver panel on wide desktops */}
      <DesktopPlayerPanel />

      {/* Persistent Audio Player */}
      <MiniPlayerBar />
      <ExpandedPlayerSheet />

      {/* Mobile bottom nav */}
      <MobileBottomNav />

      {/* Global overlays */}
      <SharedModals />
      <ToastContainer />
    </div>
  );
}

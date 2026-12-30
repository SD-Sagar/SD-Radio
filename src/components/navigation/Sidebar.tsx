import { NavLink } from 'react-router-dom';
import { PanelLeftClose, PanelLeftOpen, Download } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../hooks/useStore';
import { toggleSidebarCollapsed } from '../../redux/slices/uiSlice';
import { BrandLogo } from '../common/BrandLogo';
import { NAV_ITEMS } from './navConfig';

interface SidebarProps {
  canInstall: boolean;
  onInstall: () => void;
}

export function Sidebar({ canInstall, onInstall }: SidebarProps) {
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((s) => s.ui.sidebarCollapsed);
  const favoritesCount = useAppSelector((s) => s.library.favorites.length);

  return (
    <aside
      aria-label="Primary navigation"
      className={`hidden lg:flex flex-col shrink-0 border-r border-hairline bg-obsidian/75 backdrop-blur-xl transition-[width] duration-200 ease-out sticky top-0 h-dvh z-30 ${
        collapsed ? 'w-[4.75rem]' : 'w-[15rem] xl:w-[15.75rem]'
      }`}
    >
      {/* Logo row */}
      <div
        className={`flex items-center border-b border-hairline/70 px-3.5 h-16 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <NavLink to="/" className="min-w-0">
          <BrandLogo compact={collapsed} showTagline={!collapsed} />
        </NavLink>
        {!collapsed && (
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            aria-label="Collapse sidebar"
            className="rounded-lg p-1.5 text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <div className="flex justify-center pt-3">
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            aria-label="Expand sidebar"
            className="rounded-lg p-2 text-ink-muted hover:text-ink hover:bg-elevated/60 transition cursor-pointer"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Navigation links */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isPrimaryGroupEnd = item.to === '/my-radio';
          return (
            <div key={item.to}>
              <NavLink
                to={item.to}
                end={item.to === '/'}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                    collapsed ? 'justify-center px-2' : ''
                  } ${
                    isActive
                      ? 'bg-gradient-to-r from-arc/20 via-indigo-accent/15 to-transparent text-ink border border-arc/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-ink-secondary border border-transparent hover:bg-elevated/45 hover:text-ink'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-[1.15rem] w-[1.15rem] shrink-0 transition-colors ${
                        isActive ? 'text-arc-bright' : 'text-ink-muted group-hover:text-ink-secondary'
                      }`}
                    />
                    {!collapsed && (
                      <span className="flex-1 truncate">{item.label}</span>
                    )}
                    {!collapsed && item.to === '/my-radio' && favoritesCount > 0 && (
                      <span className="rounded-full bg-elevated px-2 py-0.5 text-[0.68rem] font-mono text-ink-secondary">
                        {favoritesCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
              {isPrimaryGroupEnd && (
                <div className="my-3 mx-2 border-t border-hairline/70" />
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom install / status */}
      <div className="p-3 border-t border-hairline/70 space-y-2 pb-24">
        {canInstall && (
          <button
            type="button"
            onClick={onInstall}
            title="Install SD-Radio"
            className={`sd-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold cursor-pointer ${
              collapsed ? 'px-2' : 'px-3'
            }`}
          >
            <Download className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Install App</span>}
          </button>
        )}
        {!collapsed && (
          <div className="px-2 pt-1 text-[0.68rem] text-ink-muted leading-relaxed">
            Global Receiver • No Accounts
          </div>
        )}
      </div>
    </aside>
  );
}

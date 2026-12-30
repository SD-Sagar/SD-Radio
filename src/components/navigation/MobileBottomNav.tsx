import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from './navConfig';

export function MobileBottomNav() {
  const items = NAV_ITEMS.filter((i) => i.primaryMobile);

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-hairline bg-obsidian/90 backdrop-blur-xl sd-safe-bottom"
    >
      <div className="flex items-stretch justify-around px-1 h-[var(--mobile-nav-h)]">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative flex flex-1 flex-col items-center justify-center gap-1 min-w-0 px-1 text-[0.65rem] font-medium transition-colors ${
                  isActive ? 'text-arc-bright' : 'text-ink-muted hover:text-ink-secondary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-full bg-gradient-to-r from-arc to-violet-accent"
                    />
                  )}
                  <Icon className="h-[1.2rem] w-[1.2rem] shrink-0" />
                  <span className="truncate max-w-full leading-none">{item.shortLabel}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

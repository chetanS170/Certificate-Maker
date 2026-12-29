import { Award, Layers, LayoutGrid, ListChecks, Moon, Sun } from 'lucide-react';
import type { StudioView } from '../types/certificate';
import type { ThemeMode } from '../utils/theme';

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  onPrimaryIssue: () => void;
  issuedCount: number;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NAV_ITEMS: {
  id: StudioView;
  label: string;
  mobileLabel: string;
  icon: typeof Award;
}[] = [
  { id: 'studio', label: 'Studio', mobileLabel: 'Studio', icon: Award },
  { id: 'batch', label: 'Batch Issue', mobileLabel: 'Batch', icon: Layers },
  { id: 'registry', label: 'Registry', mobileLabel: 'Registry', icon: ListChecks },
  { id: 'format', label: 'Format Guide', mobileLabel: 'Formats', icon: LayoutGrid },
];

export function TopBar({
  activeView,
  onSelectView,
  onPrimaryIssue,
  issuedCount,
  theme,
  onToggleTheme,
}: TopBarProps) {
  const isDark = theme === 'dark';

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-white/88 dark:bg-[#0B0B0D]/88 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08] transition-colors">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => onSelectView('studio')}
            className="font-serif text-[25px] md:text-[26px] font-semibold tracking-[-0.03em] text-[#0D0D0D] dark:text-[#F5F5F7] whitespace-nowrap shrink-0 leading-none"
          >
            Laurel
          </button>

          {/* Zone 2: Desktop single-line navigation links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative py-1 text-[13px] font-medium tracking-[-0.01em] transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#0D0D0D] dark:text-[#F5F5F7]'
                      : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#0D0D0D] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {item.id === 'registry' ? (
                    <>
                      {item.label}
                      <span className="ml-1 text-[11px] text-[#86868B] dark:text-[#8E8E93] tabular-nums">
                        {issuedCount}
                      </span>
                    </>
                  ) : (
                    item.label
                  )}
                  {isActive && (
                    <span
                      className="absolute inset-x-0 -bottom-[21px] h-[1.5px] bg-[#0D0D0D] dark:bg-[#F5F5F7]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme toggle + Primary action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={isDark}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-10 h-10 md:w-9 md:h-9 inline-flex items-center justify-center rounded-full border border-black/[0.08] dark:border-white/[0.12] bg-[#F5F5F7] dark:bg-[#1C1C1E] text-[#0D0D0D] dark:text-[#F5F5F7] hover:bg-[#EBEBED] dark:hover:bg-[#2C2C2E] transition-colors shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onPrimaryIssue}
              className="h-10 md:h-auto px-4 md:py-2 text-[13px] font-medium text-white bg-[#0D0D0D] dark:text-[#0D0D0D] dark:bg-[#F5F5F7] rounded-full hover:bg-[#262626] dark:hover:bg-white active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
            >
              <span className="md:hidden">Issue</span>
              <span className="hidden md:inline">Issue Certificate</span>
            </button>
          </div>
        </div>
      </header>

      {/* Native iOS-style frosted bottom tab bar for mobile */}
      <nav
        aria-label="Mobile"
        className="no-print md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/92 dark:bg-[#111114]/92 backdrop-blur-xl border-t border-black/[0.08] dark:border-white/[0.09] pb-safe"
      >
        <div className="grid grid-cols-4 h-[56px] max-w-lg mx-auto px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  isActive
                    ? 'text-[#0D0D0D] dark:text-[#F5F5F7]'
                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="w-[20px] h-[20px]" strokeWidth={isActive ? 2.1 : 1.7} />
                  {item.id === 'registry' && issuedCount > 0 && (
                    <span className="absolute -top-1 -right-3.5 min-w-[16px] h-[15px] px-1 rounded-full bg-[#0D0D0D] text-white dark:bg-[#F5F5F7] dark:text-[#0D0D0D] text-[10px] font-semibold leading-[15px] text-center tabular-nums">
                      {issuedCount > 99 ? '99+' : issuedCount}
                    </span>
                  )}
                </span>
                <span className={`text-[10px] leading-none tracking-[0.01em] ${isActive ? 'font-semibold' : 'font-medium'}`}>
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}

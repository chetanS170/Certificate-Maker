import type { StudioView } from '../types/certificate';

interface TopBarProps {
  activeView: StudioView;
  onSelectView: (view: StudioView) => void;
  onPrimaryIssue: () => void;
  issuedCount: number;
}

const NAV_ITEMS: { id: StudioView; label: string }[] = [
  { id: 'studio', label: 'Studio' },
  { id: 'batch', label: 'Batch Issue' },
  { id: 'registry', label: 'Registry' },
  { id: 'format', label: 'Format Guide' },
];

export function TopBar({ activeView, onSelectView, onPrimaryIssue, issuedCount }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-black/[0.06]">
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('studio')}
          className="font-serif text-[26px] font-semibold tracking-[-0.03em] text-[#0D0D0D] whitespace-nowrap shrink-0 leading-none"
        >
          Laurel
        </button>

        {/* Zone 2: Clean single-line text links */}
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
                  isActive ? 'text-[#0D0D0D]' : 'text-[#6E6E73] hover:text-[#0D0D0D]'
                }`}
              >
                {item.id === 'registry' ? (
                  <>
                    {item.label}
                    <span className="ml-1 text-[11px] text-[#86868B] tabular-nums">
                      {issuedCount}
                    </span>
                  </>
                ) : (
                  item.label
                )}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-[1.5px] bg-[#0D0D0D]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryIssue}
            className="px-4 py-2 text-[13px] font-medium text-white bg-[#0D0D0D] rounded-full hover:bg-[#262626] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
          >
            Issue Certificate
          </button>
        </div>
      </div>

      {/* Compact mobile nav bar — stays well below 15% viewport height combined */}
      <nav
        aria-label="Mobile"
        className="md:hidden flex items-center gap-5 px-5 py-2.5 border-t border-black/[0.05] overflow-x-auto bg-white"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`text-[13px] font-medium whitespace-nowrap shrink-0 pb-0.5 ${
                isActive
                  ? 'text-[#0D0D0D] border-b border-[#0D0D0D]'
                  : 'text-[#6E6E73]'
              }`}
            >
              {item.id === 'registry' ? (
                <>
                  {item.label}
                  <span className="ml-1 text-[11px] text-[#86868B] tabular-nums">
                    {issuedCount}
                  </span>
                </>
              ) : (
                item.label
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

import React from 'react';
import { useCommander } from '../../context/CommanderContext';
import { ModuleId } from '../../types/milvita';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { IconTile, Win95IconName } from '../common/Win95PixelIcon';

interface MobileBottomNavProps {
  mobileNavOpen: boolean;
  onOpenMore: () => void;
}

const PRIMARY_TABS: { id: ModuleId; label: string; iconName: Win95IconName }[] = [
  { id: 'OVERVIEW', label: 'Przegląd', iconName: 'win95_window' },
  { id: 'COMMAND_CENTER', label: 'Dowodzenie', iconName: 'workstation' },
  { id: 'AI_AGENTS', label: 'Agenci', iconName: 'network_pcs' },
  { id: 'APPROVAL_CENTER', label: 'Zatwierdzenia', iconName: 'envelope_grid' },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  mobileNavOpen,
  onOpenMore,
}) => {
  const { activeModule, setActiveModule, approvals } = useCommander();

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
  const isMoreActive =
    mobileNavOpen || !PRIMARY_TABS.some((tab) => tab.id === activeModule);

  return (
    <nav
      aria-label="Dolna nawigacja mobilna"
      className="lg:hidden win95-raised border-t-2 border-t-[#FFFFFF] px-1 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shrink-0 z-30"
    >
      {PRIMARY_TABS.map((tab) => {
        const isActive = !mobileNavOpen && activeModule === tab.id;
        const showApprovalBadge = tab.id === 'APPROVAL_CENTER' && pendingApprovals > 0;

        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveModule(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative min-h-[44px] px-1 py-1 rounded-[2px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
              isActive
                ? 'bg-[#1B365D] text-white border border-[#0C1B33]'
                : 'text-[#202020] hover:bg-[#DADADA] border border-transparent'
            }`}
          >
            {isActive && (
              <span
                className="absolute top-0 left-1 right-1 h-[2.5px] bg-[#84CC16]"
                aria-hidden="true"
              />
            )}

            <div className="relative">
              <IconTile
                name={tab.iconName}
                size={13}
                active={isActive}
                className="w-5 h-5"
              />
              {showApprovalBadge && (
                <span
                  className={`absolute -top-1.5 -right-2.5 min-w-[16px] h-[15px] px-1 rounded-[2px] text-[9px] font-mono font-bold flex items-center justify-center tabular-nums border ${
                    isActive
                      ? 'bg-[#84CC16] text-[#172604] border-[#3F6212]'
                      : 'bg-[#D99B20] text-white border-[#946300]'
                  }`}
                >
                  <AnimatedNumber value={pendingApprovals} />
                </span>
              )}
            </div>

            <span className="truncate max-w-full leading-tight">{tab.label}</span>
          </button>
        );
      })}

      <button
        type="button"
        onClick={onOpenMore}
        aria-expanded={mobileNavOpen}
        aria-label="Więcej modułów"
        className={`relative min-h-[44px] px-1 py-1 rounded-[2px] flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
          isMoreActive
            ? 'bg-[#1B365D] text-white border border-[#0C1B33]'
            : 'text-[#202020] hover:bg-[#DADADA] border border-transparent'
        }`}
      >
        {isMoreActive && (
          <span
            className="absolute top-0 left-1 right-1 h-[2.5px] bg-[#84CC16]"
            aria-hidden="true"
          />
        )}
        <IconTile
          name="folder_open"
          size={13}
          active={isMoreActive}
          className="w-5 h-5"
        />
        <span className="truncate max-w-full leading-tight">Więcej</span>
      </button>
    </nav>
  );
};

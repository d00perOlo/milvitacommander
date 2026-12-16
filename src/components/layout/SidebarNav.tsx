import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { ModuleId } from '../../types/milvita';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { IconTile, Win95PixelIcon } from '../common/Win95PixelIcon';
import { NAV_ITEMS, NavItemConfig } from './navConfig';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'milvita_sidebar_collapsed_v1';

interface SidebarNavProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeModule, setActiveModule, approvals, agents, tasks } = useCommander();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, collapsed ? '1' : '0');
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [collapsed]);

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
  const workingAgents = agents.filter(
    (a) => a.status === 'WORKING' || a.status === 'DISPATCHED'
  ).length;
  const openTasks = tasks.filter((t) => t.status !== 'DONE').length;

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const renderGroup = (
    group: NavItemConfig['group'],
    heading: string,
    isCompact: boolean
  ) => (
    <div className="space-y-0.5">
      {!isCompact ? (
        <div className="px-2 pt-2 pb-1 text-[10px] font-mono font-bold text-[#525252] tracking-wider truncate">
          {heading}
        </div>
      ) : (
        <div className="py-1 flex justify-center">
          <span className="w-5 h-[1px] bg-[#B8B8B8]" aria-hidden="true" />
        </div>
      )}

      {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
        const isActive = activeModule === item.id;
        const badgeCount =
          item.id === 'APPROVAL_CENTER'
            ? pendingApprovals
            : item.id === 'AI_AGENTS'
            ? workingAgents
            : item.id === 'TASKS'
            ? openTasks
            : 0;

        const badgeColor =
          item.id === 'APPROVAL_CENTER'
            ? isActive
              ? 'bg-[#84CC16] text-[#172604] font-bold'
              : 'bg-[#D99B20] text-white font-bold'
            : item.id === 'AI_AGENTS'
            ? 'bg-[#16803C] text-white font-bold'
            : isActive
            ? 'bg-white/20 text-white'
            : 'bg-[#D0D0D0] text-[#202020]';

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleSelect(item.id)}
            title={isCompact ? item.label : undefined}
            aria-label={item.label}
            className={`relative w-full flex items-center ${
              isCompact ? 'justify-center px-1.5 py-2' : 'justify-between px-2 py-1.5'
            } text-left text-[11px] font-semibold rounded-[2px] transition-colors whitespace-nowrap cursor-pointer ${
              isActive
                ? 'bg-[#1B365D] text-white border border-[#0C1B33]'
                : 'text-[#202020] hover:bg-[#DADADA] border border-transparent'
            }`}
          >
            {isActive && (
              <span
                className="absolute left-0 top-0.5 bottom-0.5 w-[3px] bg-[#84CC16]"
                aria-hidden="true"
              />
            )}

            <span className={`flex items-center ${isCompact ? 'justify-center' : 'gap-2 min-w-0 pl-0.5'}`}>
              <IconTile name={item.iconName} size={13} active={isActive} className="w-5 h-5" />
              {!isCompact && <span className="truncate">{item.label}</span>}
            </span>

            {!isCompact && badgeCount > 0 && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-[2px] shrink-0 ${badgeColor}`}
              >
                <AnimatedNumber value={badgeCount} />
              </span>
            )}

            {isCompact && badgeCount > 0 && (
              <span
                className={`absolute top-0.5 right-0.5 min-w-[14px] h-[14px] px-0.5 flex items-center justify-center text-[9px] font-mono tabular-nums rounded-[2px] ${badgeColor}`}
              >
                <AnimatedNumber value={badgeCount} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderSidebarBody = (isCompact: boolean, allowCollapseToggle: boolean) => (
    <div
      className={`h-full flex flex-col bg-[#E8E8E8] border-r-2 border-[#808080] select-none transition-[width] duration-150 ease-out ${
        isCompact ? 'w-14' : 'w-52'
      }`}
    >
      {/* Workstation Header Strip */}
      <div
        className={`px-2 py-2 bg-[#1B2430] text-white border-b border-[#404040] flex items-center ${
          isCompact ? 'justify-center' : 'justify-between gap-2'
        }`}
      >
        {!isCompact && (
          <div className="flex items-center gap-2 min-w-0">
            <Win95PixelIcon name="network_pcs" size={18} />
            <div className="min-w-0">
              <div className="text-[11px] font-bold tracking-wider text-white truncate">
                MILVITA OS
              </div>
              <div className="text-[9px] font-mono text-[#84CC16] truncate">
                STANOWISKO · DEMO
              </div>
            </div>
          </div>
        )}

        {allowCollapseToggle && (
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Rozwiń pasek nawigacji' : 'Zwiń pasek nawigacji'}
            title={collapsed ? 'Rozwiń nawigację' : 'Zwiń nawigację'}
            className="win95-btn p-1 text-[#202020] shrink-0"
          >
            {isCompact ? (
              <ChevronRight className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeft className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Scrollable Navigation */}
      <nav className="flex-1 overflow-y-auto p-1.5 space-y-1" aria-label="Moduły systemu">
        {renderGroup('CORE', 'STEROWANIE', isCompact)}
        {!isCompact && <div className="border-t border-[#CCCCCC] mx-1" />}
        {renderGroup('OPERATIONS', 'OPERACJE', isCompact)}
        {!isCompact && <div className="border-t border-[#CCCCCC] mx-1" />}
        {renderGroup('SYSTEM', 'SYSTEM I WIEDZA', isCompact)}
      </nav>

      {/* Compact Architecture Footer */}
      {!isCompact ? (
        <div className="px-2.5 py-1.5 border-t border-[#B8B8B8] bg-[#DCDCDC] text-[10px] font-mono text-[#404040]">
          <div className="truncate font-semibold">Brama API · DEMO</div>
          <div className="truncate text-[#525252]">Make · Airtable · Shopify</div>
        </div>
      ) : (
        <div
          className="py-1.5 border-t border-[#B8B8B8] bg-[#DCDCDC] flex justify-center"
          title="Architektura: Brama API · Make · Airtable · Shopify (DEMO)"
        >
          <Win95PixelIcon name="window_plug" size={16} />
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <aside className="hidden lg:block shrink-0 h-full">
        {renderSidebarBody(collapsed, true)}
      </aside>

      {/* Mobile / Tablet drawer (always expanded when open) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full shadow-xl">
            {renderSidebarBody(false, false)}
          </aside>
        </div>
      )}
    </>
  );
};

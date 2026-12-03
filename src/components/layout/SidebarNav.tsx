import React from 'react';
import {
  Activity,
  BookOpen,
  Bot,
  Briefcase,
  CheckSquare,
  ClipboardCheck,
  FileText,
  History,
  LayoutDashboard,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  TerminalSquare,
  TrendingUp,
  Truck,
} from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { ModuleId } from '../../types/milvita';

interface NavItem {
  id: ModuleId;
  label: string;
  icon: React.ReactNode;
  group: 'CORE' | 'OPERATIONS' | 'SYSTEM';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'OVERVIEW', label: 'OVERVIEW', icon: <LayoutDashboard className="w-4 h-4" />, group: 'CORE' },
  {
    id: 'COMMAND_CENTER',
    label: 'COMMAND CENTER',
    icon: <TerminalSquare className="w-4 h-4" />,
    group: 'CORE',
  },
  { id: 'AI_AGENTS', label: 'AI AGENTS', icon: <Bot className="w-4 h-4" />, group: 'CORE' },
  {
    id: 'APPROVAL_CENTER',
    label: 'APPROVAL CENTER',
    icon: <CheckSquare className="w-4 h-4" />,
    group: 'CORE',
  },
  { id: 'PRODUCTS', label: 'PRODUCTS', icon: <Package className="w-4 h-4" />, group: 'OPERATIONS' },
  { id: 'FINANCE', label: 'FINANCE', icon: <Activity className="w-4 h-4" />, group: 'OPERATIONS' },
  { id: 'SUPPLIERS', label: 'SUPPLIERS', icon: <Truck className="w-4 h-4" />, group: 'OPERATIONS' },
  {
    id: 'COMPLIANCE',
    label: 'COMPLIANCE',
    icon: <ShieldCheck className="w-4 h-4" />,
    group: 'OPERATIONS',
  },
  {
    id: 'MARKET_INTELLIGENCE',
    label: 'MARKET INTELLIGENCE',
    icon: <TrendingUp className="w-4 h-4" />,
    group: 'OPERATIONS',
  },
  { id: 'SALES', label: 'SALES', icon: <ShoppingBag className="w-4 h-4" />, group: 'OPERATIONS' },
  {
    id: 'PROCUREMENT_MON',
    label: 'PROCUREMENT / MON',
    icon: <Briefcase className="w-4 h-4" />,
    group: 'OPERATIONS',
  },
  {
    id: 'TASKS',
    label: 'TASKS',
    icon: <ClipboardCheck className="w-4 h-4" />,
    group: 'SYSTEM',
  },
  { id: 'REPORTS', label: 'REPORTS', icon: <FileText className="w-4 h-4" />, group: 'SYSTEM' },
  {
    id: 'KNOWLEDGE_CENTER',
    label: 'KNOWLEDGE CENTER',
    icon: <BookOpen className="w-4 h-4" />,
    group: 'SYSTEM',
  },
  {
    id: 'EXECUTION_HISTORY',
    label: 'EXECUTION HISTORY',
    icon: <History className="w-4 h-4" />,
    group: 'SYSTEM',
  },
  { id: 'SETTINGS', label: 'SETTINGS', icon: <Settings className="w-4 h-4" />, group: 'SYSTEM' },
];

interface SidebarNavProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeModule, setActiveModule, approvals, agents, tasks } = useCommander();

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING').length;
  const workingAgents = agents.filter(
    (a) => a.status === 'WORKING' || a.status === 'DISPATCHED'
  ).length;
  const openTasks = tasks.filter((t) => t.status !== 'DONE').length;

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    onCloseMobile();
  };

  const renderGroup = (group: NavItem['group'], heading: string) => (
    <div className="space-y-0.5">
      <div className="px-2.5 pt-2 pb-1 text-[10px] font-mono font-bold text-[#525252] tracking-wider">
        {heading}
      </div>
      {NAV_ITEMS.filter((i) => i.group === group).map((item) => {
        const isActive = activeModule === item.id;
        return (
          <button
            key={item.id}
            onClick={() => handleSelect(item.id)}
            className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 text-left text-xs font-semibold rounded-[2px] transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#1B365D] text-white border border-[#0C1B33]'
                : 'text-[#202020] hover:bg-[#DCDCDC] border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <span className={isActive ? 'text-[#84CC16]' : 'text-[#404040]'}>{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </span>

            {item.id === 'APPROVAL_CENTER' && pendingApprovals > 0 && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-[2px] shrink-0 ${
                  isActive ? 'bg-[#84CC16] text-[#172604] font-bold' : 'bg-[#D99B20] text-white'
                }`}
              >
                {pendingApprovals}
              </span>
            )}
            {item.id === 'AI_AGENTS' && workingAgents > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-[2px] bg-[#16803C] text-white shrink-0">
                {workingAgents}
              </span>
            )}
            {item.id === 'TASKS' && openTasks > 0 && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded-[2px] shrink-0 ${
                  isActive ? 'bg-white/20 text-white' : 'bg-[#D0D0D0] text-[#202020]'
                }`}
              >
                {openTasks}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const content = (
    <div className="h-full flex flex-col bg-[#E8E8E8] border-r-2 border-[#808080] w-60 select-none">
      {/* Brand Plate */}
      <div className="p-3 bg-[#1B2430] text-white border-b-2 border-[#404040] flex items-center gap-2.5">
        <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0" aria-hidden="true">
          <rect width="36" height="36" rx="2" fill="#2A3647" stroke="#84CC16" strokeWidth="1.5" />
          <path d="M7 26V10h4.5l6.5 9.5L24.5 10H29v16h-4V16.5L19 25h-2L11 16.5V26H7z" fill="#84CC16" />
        </svg>
        <div className="min-w-0">
          <div className="text-xs font-bold tracking-wider text-white truncate">MILVITA</div>
          <div className="text-[10px] font-mono text-[#84CC16] truncate">
            COMMANDER OS · DEMO
          </div>
        </div>
      </div>

      {/* Scrollable Menu */}
      <nav className="flex-1 overflow-y-auto p-1.5 space-y-1.5" aria-label="Moduły systemu">
        {renderGroup('CORE', 'STEROWANIE CENTRALNE')}
        <div className="border-t border-[#C8C8C8] mx-1" />
        {renderGroup('OPERATIONS', 'MODUŁY OPERACYJNE')}
        <div className="border-t border-[#C8C8C8] mx-1" />
        {renderGroup('SYSTEM', 'RAPORTY I SYSTEM')}
      </nav>

      {/* Architecture Footer Plate */}
      <div className="p-2 border-t border-[#B0B0B0] bg-[#DCDCDC] text-[10px] font-mono text-[#404040]">
        <div>Architektura: API Gateway</div>
        <div className="truncate">Make · Airtable · Shopify</div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 h-full">{content}</aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full shadow-xl">{content}</aside>
        </div>
      )}
    </>
  );
};

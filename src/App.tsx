import React, { useEffect, useState } from 'react';
import { AgentDetailModal } from './components/agents/AgentDetailModal';
import { AgentsView } from './components/agents/AgentsView';
import { CommandCenterView } from './components/command/CommandCenterView';
import { OfflineIndicator } from './components/common/PWAWidgets';
import { KnowledgeCenterView } from './components/knowledge/KnowledgeCenterView';
import { BottomStatusBar } from './components/layout/BottomStatusBar';
import { MobileBottomNav } from './components/layout/MobileBottomNav';
import { TopSystemBar } from './components/layout/TopSystemBar';
import { ApprovalCenterView } from './components/modules/ApprovalCenterView';
import { ExecutionHistoryView } from './components/modules/ExecutionHistoryView';
import {
  ComplianceView,
  MarketIntelView,
  ProcurementMonView,
  SalesView,
  SuppliersView,
} from './components/modules/OperationsViews';
import { OverviewView } from './components/modules/OverviewView';
import { FinanceView, ProductsView } from './components/modules/ProductsFinanceViews';
import { ReportsView } from './components/modules/ReportsView';
import { RoadmapGanttView } from './components/modules/RoadmapGanttView';
import { SettingsView, TasksView } from './components/modules/TasksSettingsViews';
import { Breadcrumbs } from './components/navigation/Breadcrumbs';
import { CommandPalette } from './components/navigation/CommandPalette';
import { ModulePlaceholder } from './components/navigation/ModulePlaceholder';
import { Sidebar } from './components/navigation/Sidebar';
import { MODULE_BY_ID } from './config/moduleRegistry';
import { CommanderProvider, useCommander } from './context/CommanderContext';
import { NavigationProvider, useNavigation } from './hooks/useNavigation';

const ActiveModuleRouter: React.FC = () => {
  const { activeModule, activeModuleDef } = useNavigation();

  switch (activeModule) {
    case 'OVERVIEW':
      return <OverviewView />;
    case 'COMMAND_CENTER':
      return <CommandCenterView />;
    case 'AI_AGENTS':
      return <AgentsView />;
    case 'APPROVAL_CENTER':
      return <ApprovalCenterView />;
    case 'PRODUCTS':
      return <ProductsView />;
    case 'FINANCE':
      return <FinanceView />;
    case 'SUPPLIERS':
      return <SuppliersView />;
    case 'COMPLIANCE':
      return <ComplianceView />;
    case 'MARKET_INTELLIGENCE':
      return <MarketIntelView />;
    case 'SALES':
      return <SalesView />;
    case 'PROCUREMENT_MON':
      return <ProcurementMonView />;
    case 'TASKS':
      return <TasksView />;
    case 'REPORTS':
      return <ReportsView />;
    case 'KNOWLEDGE_CENTER':
      return <KnowledgeCenterView />;
    case 'EXECUTION_HISTORY':
      return <ExecutionHistoryView />;
    case 'ROADMAP':
      return <RoadmapGanttView />;
    case 'SETTINGS':
      return <SettingsView focus="GENERAL" />;
    case 'INTEGRATIONS':
      return <SettingsView focus="INTEGRATIONS" />;
    default:
      return <ModulePlaceholder module={activeModuleDef ?? MODULE_BY_ID.OVERVIEW} />;
  }
};

const CommanderShell: React.FC = () => {
  const { globalSearch } = useCommander();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        const isEditable =
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          Boolean(target?.isContentEditable);

        if (!isEditable) {
          e.preventDefault();
          setPaletteOpen(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[#C0C0C0] text-[#202020]">
      <TopSystemBar
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((v) => !v)}
        onOpenCommandPalette={() => setPaletteOpen(true)}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden">
        <Sidebar
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto overflow-x-hidden p-2 sm:p-3.5 lg:p-4 bg-[#C0C0C0]">
          <div className="max-w-[1440px] mx-auto space-y-3 pb-2">
            {/* Mobile / Tablet Breadcrumb Bar */}
            <div className="lg:hidden win95-sunken bg-[#F4F6F9] px-2.5 py-1.5">
              <Breadcrumbs />
            </div>

            <ActiveModuleRouter />
          </div>
        </main>
      </div>

      <MobileBottomNav
        mobileNavOpen={mobileNavOpen}
        onOpenMore={() => setMobileNavOpen(true)}
      />
      <BottomStatusBar />
      <CommandPalette
        open={paletteOpen}
        initialQuery={globalSearch}
        onClose={() => setPaletteOpen(false)}
      />
      <AgentDetailModal />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <CommanderProvider>
      <NavigationProvider>
        <CommanderShell />
      </NavigationProvider>
    </CommanderProvider>
  );
}

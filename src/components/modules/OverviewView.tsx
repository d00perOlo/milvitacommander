import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckSquare,
  FileText,
  LayoutDashboard,
  Play,
  ShieldAlert,
} from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { DemoModeNotice } from '../common/StatusBadges';
import { Win95Window } from '../common/Win95Window';

export const OverviewView: React.FC = () => {
  const {
    agents,
    approvals,
    reports,
    executionHistory,
    products,
    tenders,
    complianceDocs,
    executeCommand,
    setActiveModule,
    setSelectedReportId,
    setSelectedExecutionId,
    openAgentDetail,
  } = useCommander();

  const [quickCmd, setQuickCmd] = useState('');

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING');
  const missingOrConflictDocs = complianceDocs.filter(
    (d) => d.status === 'MISSING' || d.status === 'CONFLICT'
  );

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="OVERVIEW — PODSUMOWANIE OPERACYJNE SYSTEMU MILVITA" />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="win95-window p-3 bg-white">
          <div className="text-[11px] font-mono text-[#525252]">ZESPÓŁ AGENTÓW AI</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#202020] mt-1">
            {agents.length} aktywnych ról
          </div>
          <div className="text-[11px] text-[#16803C] mt-1 font-medium">
            Gotowość operacyjna DEMO
          </div>
        </div>

        <button
          onClick={() => setActiveModule('APPROVAL_CENTER')}
          className="win95-window p-3 bg-white text-left hover:bg-[#FFFDF5] transition-colors"
        >
          <div className="text-[11px] font-mono text-[#525252]">OCZEKUJĄCE AKCEPTACJE</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#D99B20] mt-1">
            {pendingApprovals.length} decyzji
          </div>
          <div className="text-[11px] text-[#202020] mt-1 flex items-center gap-1">
            <span>Otwórz Approval Center</span>
            <ArrowRight className="w-3 h-3" />
          </div>
        </button>

        <button
          onClick={() => setActiveModule('COMPLIANCE')}
          className="win95-window p-3 bg-white text-left hover:bg-[#FDF4F4] transition-colors"
        >
          <div className="text-[11px] font-mono text-[#525252]">ALERTY COMPLIANCE / MON</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#C83B35] mt-1">
            {missingOrConflictDocs.length} blokery
          </div>
          <div className="text-[11px] text-[#202020] mt-1">
            {tenders.length} aktywne przetargi PZP
          </div>
        </button>

        <button
          onClick={() => setActiveModule('PRODUCTS')}
          className="win95-window p-3 bg-white text-left hover:bg-[#F5F9FD] transition-colors"
        >
          <div className="text-[11px] font-mono text-[#525252]">KATALOG MASTER SKU</div>
          <div className="text-xl font-bold font-mono tabular-nums text-[#1B365D] mt-1">
            {products.length} zestawy racji
          </div>
          <div className="text-[11px] text-[#202020] mt-1">
            {reports.length} raporty w bazie
          </div>
        </button>
      </div>

      {/* Quick Command Bar */}
      <Win95Window
        title="SZYBKIE POLECENIE DO ORCHESTRATORA"
        icon={<LayoutDashboard className="w-4 h-4" />}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!quickCmd.trim()) return;
            executeCommand(quickCmd);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={quickCmd}
            onChange={(e) => setQuickCmd(e.target.value)}
            placeholder="Wpisz polecenie np. Przeanalizuj rentowność MILVITA LIGHT 12H..."
            className="win95-sunken flex-1 px-3 py-1.5 text-xs"
          />
          <button type="submit" className="win95-btn-lime px-4 py-1.5 text-xs whitespace-nowrap">
            <Play className="w-3.5 h-3.5" />
            <span>Uruchom w Command Center</span>
          </button>
        </form>
      </Win95Window>

      {/* Main 2-Col Overview */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        {/* Pending Approvals */}
        <Win95Window
          title="OCZEKUJĄCE AKCEPTACJE ZARZĄDU"
          icon={<CheckSquare className="w-4 h-4" />}
          headerRight={
            <button
              onClick={() => setActiveModule('APPROVAL_CENTER')}
              className="win95-btn px-2 py-0.5 text-[10px]"
            >
              Wszystkie
            </button>
          }
        >
          <div className="win95-sunken bg-white divide-y divide-[#E4E4E4]">
            {pendingApprovals.length === 0 ? (
              <div className="p-4 text-xs text-[#525252]">Brak oczekujących akceptacji.</div>
            ) : (
              pendingApprovals.slice(0, 4).map((a) => (
                <div key={a.id} className="p-2.5 flex items-start justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] text-[#946300] font-bold">
                      {a.id} · {a.category}
                    </div>
                    <div className="font-bold text-[#202020] truncate">{a.title}</div>
                    <div className="text-[11px] text-[#525252] truncate">{a.proposedChange}</div>
                  </div>
                  <button
                    onClick={() => setActiveModule('APPROVAL_CENTER')}
                    className="win95-btn-primary px-2.5 py-1 text-[11px] shrink-0"
                  >
                    Rozpatrz
                  </button>
                </div>
              ))
            )}
          </div>
        </Win95Window>

        {/* Recent Reports */}
        <Win95Window
          title="OSTATNIE RAPORTY SYSTEMOWE"
          icon={<FileText className="w-4 h-4" />}
          headerRight={
            <button
              onClick={() => setActiveModule('REPORTS')}
              className="win95-btn px-2 py-0.5 text-[10px]"
            >
              Report Center
            </button>
          }
        >
          <div className="win95-sunken bg-white divide-y divide-[#E4E4E4]">
            {reports.slice(0, 4).map((rep) => (
              <div key={rep.id} className="p-2.5 flex items-start justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-[#1B365D] font-bold">
                    {rep.id} · {rep.createdAt}
                  </div>
                  <div className="font-bold text-[#202020] truncate">{rep.title}</div>
                  <div className="text-[11px] text-[#525252] truncate">{rep.summary}</div>
                </div>
                <button
                  onClick={() => {
                    setSelectedReportId(rep.id);
                    setActiveModule('REPORTS');
                  }}
                  className="win95-btn px-2.5 py-1 text-[11px] shrink-0"
                >
                  Otwórz
                </button>
              </div>
            ))}
          </div>
        </Win95Window>
      </div>

      {/* Agents Snapshot + Recent Executions */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <Win95Window title="STATUS ZESPOŁU AGENTÓW AI" icon={<Bot className="w-4 h-4" />}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {agents.map((ag) => (
              <button
                key={ag.id}
                onClick={() => openAgentDetail(ag.id)}
                className="win95-raised p-2 bg-[#F6F6F6] hover:bg-white text-left flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#202020] truncate">{ag.name}</div>
                  <div className="text-[10px] font-mono text-[#525252] truncate">
                    Zadania: {ag.completedTasksCount} · {ag.code}
                  </div>
                </div>
                <span className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-white border border-[#B0B0B0] shrink-0">
                  {ag.status}
                </span>
              </button>
            ))}
          </div>
        </Win95Window>

        <Win95Window title="OSTATNIE WYKONANIA POLECEŃ" icon={<ShieldAlert className="w-4 h-4" />}>
          <div className="win95-sunken bg-white divide-y divide-[#E4E4E4]">
            {executionHistory.slice(0, 5).map((exe) => (
              <div key={exe.id} className="p-2.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] text-[#525252]">
                    {exe.id} · {exe.startedAt} · {exe.status}
                  </div>
                  <div className="font-semibold text-[#202020] truncate">{exe.command}</div>
                </div>
                <button
                  onClick={() => {
                    setSelectedExecutionId(exe.id);
                    setActiveModule('EXECUTION_HISTORY');
                  }}
                  className="win95-btn px-2 py-1 text-[10px] shrink-0"
                >
                  Szczegóły
                </button>
              </div>
            ))}
          </div>
        </Win95Window>
      </div>
    </div>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  FileText,
  Pause,
  Play,
  ShieldCheck,
  Square,
  TerminalSquare,
} from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { SAMPLE_COMMANDS } from '../../data/scenarios';
import { DataQualityBadge, DemoModeNotice } from '../common/StatusBadges';
import { Win95Window } from '../common/Win95Window';
import { LiveExecutionFlow } from './LiveExecutionFlow';

export const CommandCenterView: React.FC = () => {
  const {
    activeExecution,
    executionSpeed,
    setExecutionSpeed,
    executeCommand,
    pauseExecution,
    resumeExecution,
    abortExecution,
    clearActiveExecution,
    recentCommands,
    reports,
    setSelectedReportId,
    setActiveModule,
    agents,
    openAgentDetail,
  } = useCommander();

  const [commandInput, setCommandInput] = useState('Przeanalizuj rentowność MILVITA LIGHT 12H.');
  const logContainerRef = useRef<HTMLDivElement | null>(null);
  const timelineContainerRef = useRef<HTMLDivElement | null>(null);

  const isRunning = activeExecution.status === 'RUNNING' || activeExecution.status === 'VALIDATING';
  const isPaused = activeExecution.status === 'PAUSED';

  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [activeExecution.orchestratorLogs.length]);

  useEffect(() => {
    if (timelineContainerRef.current) {
      timelineContainerRef.current.scrollTop = timelineContainerRef.current.scrollHeight;
    }
  }, [activeExecution.timeline.length]);

  const activeReport = activeExecution.finalReportId
    ? reports.find((r) => r.id === activeExecution.finalReportId)
    : null;

  const handleExecute = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!commandInput.trim()) return;
    executeCommand(commandInput);
  };

  const handleRunPreset = (cmd: string) => {
    setCommandInput(cmd);
    executeCommand(cmd);
  };

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="COMMAND CENTER — TRYB SYMULACJI ORKIESTRACJI" />

      {/* 1. Command Input Window */}
      <Win95Window
        title="COMMAND CENTER — CENTRALNA KONSOLA POLECEŃ"
        subtitle={activeExecution.executionId ? `Execution ID: ${activeExecution.executionId}` : 'Gotowy'}
        icon={<TerminalSquare className="w-4 h-4" />}
        headerRight={
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono bg-[#172604] text-[#84CC16] px-1.5 py-0.5 rounded-[2px]">
              TRYB DEMO
            </span>
          </div>
        }
      >
        <form onSubmit={handleExecute} className="space-y-3">
          <div>
            <label
              htmlFor="milvita-command-input"
              className="block text-xs font-bold text-[#202020] mb-1"
            >
              COMMAND INPUT (wydaj polecenie w języku naturalnym):
            </label>
            <textarea
              id="milvita-command-input"
              rows={2}
              value={commandInput}
              onChange={(e) => setCommandInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleExecute();
                }
              }}
              placeholder="Np. Przeanalizuj rentowność MILVITA LIGHT 12H..."
              className="w-full win95-sunken p-2.5 text-sm text-[#202020] placeholder-[#707070] focus:outline-none resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={!commandInput.trim() || isRunning || isPaused}
                className="win95-btn-lime px-4 py-1.5 text-xs uppercase tracking-wide"
              >
                <Play className="w-3.5 h-3.5" />
                <span>EXECUTE</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCommandInput('');
                  clearActiveExecution();
                }}
                className="win95-btn px-3 py-1.5 text-xs"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>CLEAR</span>
              </button>

              {(isRunning || isPaused) && (
                <>
                  {isPaused ? (
                    <button
                      type="button"
                      onClick={resumeExecution}
                      className="win95-btn-primary px-3 py-1.5 text-xs"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Wznów</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={pauseExecution}
                      className="win95-btn px-3 py-1.5 text-xs"
                    >
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pauza</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={abortExecution}
                    className="win95-btn px-3 py-1.5 text-xs text-[#C83B35]"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>Przerwij</span>
                  </button>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#525252] font-mono">Prędkość symulacji:</span>
              <button
                type="button"
                onClick={() => setExecutionSpeed(1)}
                className={`px-2 py-1 font-mono text-[11px] rounded-[2px] border ${
                  executionSpeed === 1
                    ? 'bg-[#1B365D] text-white border-[#0C1B33]'
                    : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
                }`}
              >
                1x
              </button>
              <button
                type="button"
                onClick={() => setExecutionSpeed(2)}
                className={`px-2 py-1 font-mono text-[11px] rounded-[2px] border ${
                  executionSpeed === 2
                    ? 'bg-[#1B365D] text-white border-[#0C1B33]'
                    : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
                }`}
              >
                2x
              </button>
            </div>
          </div>

          {/* Sample Preset Commands */}
          <div className="pt-2 border-t border-[#C8C8C8] space-y-1.5">
            <div className="text-[11px] font-bold text-[#404040]">
              Przykładowe scenariusze demonstracyjne (kliknij, aby uruchomić):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_COMMANDS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleRunPreset(item.command)}
                  className="win95-btn px-2.5 py-1 text-[11px] text-left"
                  title={item.tag}
                >
                  <span className="text-[#1B365D] font-semibold">{item.command}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => handleRunPreset('Symuluj błąd połączenia Shopify')}
                className="win95-btn px-2.5 py-1 text-[11px] text-[#C83B35]"
              >
                Testuj obsługę błędu
              </button>
            </div>
          </div>

          {/* Recent Commands */}
          {recentCommands.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#525252]">
              <span className="font-mono font-semibold">Ostatnie:</span>
              {recentCommands.slice(0, 4).map((cmd, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCommandInput(cmd)}
                  className="underline hover:text-[#1B365D] truncate max-w-[260px]"
                >
                  {cmd}
                </button>
              ))}
            </div>
          )}
        </form>
      </Win95Window>

      {/* Error Alert if Execution Failed */}
      {activeExecution.status === 'FAILED' && activeExecution.errorMessage && (
        <div className="win95-window border-[#C83B35] bg-[#FDF2F2] p-3 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-[#C83B35] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-[#C83B35]">
                AWARIA WYKONANIA · {activeExecution.executionId || 'BRAK ID'}
              </div>
              <p className="text-xs text-[#202020] mt-0.5">{activeExecution.errorMessage}</p>
            </div>
          </div>
          <button
            onClick={() => handleExecute()}
            className="win95-btn px-3 py-1 text-xs shrink-0"
          >
            Ponów
          </button>
        </div>
      )}

      {/* 2. Live Agent Execution Flow */}
      <Win95Window
        title="LIVE AGENT EXECUTION — MONITORING PRZEPŁYWU ZADAŃ"
        subtitle={
          activeExecution.executionId
            ? `${activeExecution.executionId} · Status: ${activeExecution.status}`
            : 'Kliknij dowolnego agenta, aby otworzyć panel szczegółowy'
        }
        headerRight={
          <div className="flex items-center gap-1.5 text-[11px] font-mono">
            <span>Status:</span>
            <span className="px-1.5 py-0.5 bg-white text-[#202020] rounded-[2px] font-bold">
              {activeExecution.status}
            </span>
          </div>
        }
      >
        <LiveExecutionFlow />
      </Win95Window>

      {/* 3. Orchestrator Log + Execution Timeline (2 columns) */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
        <Win95Window
          title="AI ORCHESTRATOR — ORCHESTRATOR LOG (DEMO)"
          subtitle="CENTRAL CONTROL"
        >
          <div
            ref={logContainerRef}
            className="win95-sunken bg-[#141920] text-[#E6EDF3] p-2.5 h-64 overflow-y-auto font-mono text-[11px] space-y-1"
          >
            {activeExecution.orchestratorLogs.length === 0 ? (
              <div className="text-[#9AA5B1]">
                [SYSTEM] AI Orchestrator gotowy. Wprowadź polecenie i kliknij EXECUTE.
              </div>
            ) : (
              activeExecution.orchestratorLogs.map((entry, idx) => (
                <div key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[#8B949E] shrink-0 tabular-nums">[{entry.timestamp}]</span>
                  <span
                    className={
                      entry.level === 'SUCCESS'
                        ? 'text-[#84CC16] font-semibold'
                        : entry.level === 'DISPATCH'
                        ? 'text-[#79C0FF]'
                        : entry.level === 'WARN'
                        ? 'text-[#F2CC60]'
                        : entry.level === 'ERROR'
                        ? 'text-[#FF7B72] font-semibold'
                        : 'text-[#E6EDF3]'
                    }
                  >
                    {entry.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </Win95Window>

        <Win95Window
          title="EXECUTION TIMELINE — DZIENNIK ZDARZEŃ"
          subtitle={`${activeExecution.timeline.length} zdarzeń`}
        >
          <div
            ref={timelineContainerRef}
            className="win95-sunken bg-white p-2 h-64 overflow-y-auto divide-y divide-[#E4E4E4]"
          >
            {activeExecution.timeline.length === 0 ? (
              <div className="p-4 text-xs text-[#525252] text-center">
                Brak aktywnego przebiegu. Uruchom jeden ze scenariuszy powyżej, aby obserwować komunikację między Orchestratorem a agentami.
              </div>
            ) : (
              activeExecution.timeline.map((ev) => {
                const linkedAgent = ev.agentId
                  ? agents.find((a) => a.id === ev.agentId)
                  : undefined;
                return (
                  <div key={ev.id} className="py-1.5 px-1 text-xs flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                        <span className="text-[#525252] tabular-nums">[{ev.timestamp}]</span>
                        <span className="px-1 py-0.5 bg-[#E8E8E8] border border-[#B0B0B0] font-bold text-[#202020]">
                          {ev.type}
                        </span>
                        <span className="text-[#1B365D] font-semibold">
                          {ev.source}
                          {ev.target ? ` → ${ev.target}` : ''}
                        </span>
                      </div>
                      <div className="text-xs text-[#202020]">{ev.message}</div>
                    </div>
                    {linkedAgent && (
                      <button
                        onClick={() => openAgentDetail(linkedAgent.id)}
                        className="win95-btn px-1.5 py-0.5 text-[10px] shrink-0"
                      >
                        Inspekcja
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </Win95Window>
      </div>

      {/* 4. Final Orchestrator Output */}
      {activeExecution.status === 'COMPLETED' && activeReport && (
        <Win95Window
          title="WYNIK KOŃCOWY ORCHESTRATORA"
          subtitle={activeReport.id}
          icon={<CheckCircle2 className="w-4 h-4" />}
          headerRight={
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => {
                  setSelectedReportId(activeReport.id);
                  setActiveModule('REPORTS');
                }}
                className="win95-btn-lime px-2.5 py-0.5 text-[11px]"
              >
                <FileText className="w-3 h-3" />
                <span>Otwórz pełny raport</span>
              </button>
              {activeExecution.generatedApprovalId && (
                <button
                  onClick={() => setActiveModule('APPROVAL_CENTER')}
                  className="win95-btn px-2.5 py-0.5 text-[11px]"
                >
                  <ShieldCheck className="w-3 h-3 text-[#D99B20]" />
                  <span>Przejdź do Approval Center</span>
                </button>
              )}
            </div>
          }
        >
          <div className="space-y-3">
            <div className="win95-sunken p-3 bg-[#F3FAF4] border-[#16803C] flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-xs sm:text-sm font-bold text-[#16803C]">
                ZADANIE ZAKOŃCZONE. WYNIKI ZWERYFIKOWANE. RAPORT GOTOWY.
              </div>
              <span className="text-[11px] font-mono text-[#404040]">
                {activeReport.id} · {activeExecution.executionId}
              </span>
            </div>

            <div className="win95-sunken p-3 bg-white space-y-2">
              <div className="text-sm font-bold text-[#202020]">{activeReport.title}</div>
              <p className="text-xs text-[#303030] leading-relaxed">{activeReport.summary}</p>

              <div className="pt-2 border-t border-[#DCDCDC]">
                <div className="text-[11px] font-bold text-[#404040] mb-1.5">
                  Zweryfikowane ustalenia (Data Quality Control):
                </div>
                <div className="divide-y divide-[#EAEAEA]">
                  {activeReport.findings.map((f) => (
                    <div
                      key={f.id}
                      className="py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-[#202020]">{f.title}: </span>
                        <span className="font-mono tabular-nums text-[#1B365D]">{f.value}</span>
                      </div>
                      <DataQualityBadge quality={f.quality} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Win95Window>
      )}
    </div>
  );
};

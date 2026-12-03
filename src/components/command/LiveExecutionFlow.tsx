import React from 'react';
import { ArrowDown, ArrowRight, CheckCircle2, Cpu, Loader2, ShieldAlert } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { PipelineStageId } from '../../types/milvita';
import { AgentStatusBadge, DataQualityBadge } from '../common/StatusBadges';

const PIPELINE_STEPS: { id: PipelineStageId; label: string }[] = [
  { id: 'USER_COMMAND', label: 'USER COMMAND' },
  { id: 'ORCHESTRATOR_RECEIVES', label: 'ORCHESTRATOR RECEIVES' },
  { id: 'TASK_DECOMPOSITION', label: 'TASK DECOMPOSITION' },
  { id: 'AGENT_DISPATCH', label: 'AGENT DISPATCH' },
  { id: 'AGENT_WORKING', label: 'AGENT WORKING' },
  { id: 'DATA_COLLECTION', label: 'DATA COLLECTION' },
  { id: 'AGENT_ANALYSIS', label: 'AGENT ANALYSIS' },
  { id: 'AGENT_RESULT_RETURNED', label: 'RESULT RETURNED' },
  { id: 'ORCHESTRATOR_VALIDATION', label: 'VALIDATION' },
  { id: 'FINAL_REPORT', label: 'FINAL REPORT' },
  { id: 'MISSION_COMPLETED', label: 'MISSION COMPLETED' },
];

export const LiveExecutionFlow: React.FC = () => {
  const { activeExecution, agents, openAgentDetail } = useCommander();

  const currentStageIndex = activeExecution.currentStage
    ? PIPELINE_STEPS.findIndex((s) => s.id === activeExecution.currentStage)
    : -1;

  const dispatchedAgents =
    activeExecution.assignedAgents.length > 0
      ? agents.filter((a) => activeExecution.assignedAgents.includes(a.id))
      : agents.slice(0, 4);

  const isFlowActive =
    activeExecution.status === 'RUNNING' || activeExecution.status === 'VALIDATING';

  return (
    <div className="space-y-3">
      {/* 11-Stage Pipeline Stepper */}
      <div className="win95-sunken p-2.5 bg-white">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-mono font-bold text-[#202020]">
            PRZEPŁYW MISJI (LIVE EXECUTION PIPELINE · DEMO)
          </span>
          <span className="text-[11px] font-mono text-[#525252] tabular-nums">
            Etap: {currentStageIndex >= 0 ? `${currentStageIndex + 1}/${PIPELINE_STEPS.length}` : '0/11'}
          </span>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1.5">
          {PIPELINE_STEPS.map((step, idx) => {
            const isCompleted =
              activeExecution.status === 'COMPLETED' ||
              (currentStageIndex > idx && activeExecution.status !== 'IDLE');
            const isCurrent =
              currentStageIndex === idx &&
              activeExecution.status !== 'IDLE' &&
              activeExecution.status !== 'COMPLETED';
            const isFailedHere =
              activeExecution.status === 'FAILED' && currentStageIndex === idx;

            return (
              <React.Fragment key={step.id}>
                <div
                  className={`px-2 py-1.5 rounded-[2px] border text-[10px] font-mono font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 ${
                    isFailedHere
                      ? 'bg-[#FBEAEA] border-[#C83B35] text-[#C83B35]'
                      : isCurrent
                      ? 'bg-[#1B365D] border-[#0C1B33] text-[#84CC16]'
                      : isCompleted
                      ? 'bg-[#E6F4EA] border-[#16803C] text-[#16803C]'
                      : 'bg-[#F2F2F2] border-[#C0C0C0] text-[#666666]'
                  }`}
                >
                  {isCurrent && <Loader2 className="w-3 h-3 animate-spin" />}
                  {isCompleted && <CheckCircle2 className="w-3 h-3" />}
                  {isFailedHere && <ShieldAlert className="w-3 h-3" />}
                  <span>{step.label}</span>
                </div>
                {idx < PIPELINE_STEPS.length - 1 && (
                  <ArrowRight
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isCompleted || isCurrent ? 'text-[#16803C]' : 'text-[#A0A0A0]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Interactive Central Control -> Active Agents Data Flow */}
      <div className="win95-sunken p-3 bg-[#F7F8FA]">
        <div className="flex flex-col lg:flex-row items-stretch gap-3">
          {/* Central Orchestrator Node */}
          <div className="lg:w-64 shrink-0 win95-raised p-3 bg-[#1B365D] text-white flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#84CC16] text-[#172604] font-bold rounded-[2px]">
                  CENTRAL CONTROL
                </span>
                <span className="text-[10px] font-mono text-white/80">
                  {activeExecution.status}
                </span>
              </div>
              <div className="mt-2 text-sm font-bold tracking-wide">AI ORCHESTRATOR</div>
              <div className="mt-1 text-[11px] text-white/80">
                {activeExecution.intent || 'Oczekiwanie na polecenie użytkownika'}
              </div>
            </div>

            <div className="mt-3 pt-2 border-t border-white/20 text-[11px] font-mono text-white/90">
              {activeExecution.executionId ? (
                <span>ID: {activeExecution.executionId}</span>
              ) : (
                <span>Gotowy do dekompozycji zadań</span>
              )}
            </div>
          </div>

          {/* Animated SVG Flow Connector (Desktop) */}
          <div className="hidden lg:flex items-center justify-center w-12 shrink-0">
            <svg viewBox="0 0 48 120" className="w-12 h-28" aria-hidden="true">
              <path
                d="M2 60 C20 60, 20 20, 46 20"
                fill="none"
                stroke={isFlowActive ? '#16803C' : '#9AA2AC'}
                strokeWidth="2"
                className={isFlowActive ? 'animate-flow-dash' : ''}
              />
              <path
                d="M2 60 L46 60"
                fill="none"
                stroke={isFlowActive ? '#3478B8' : '#9AA2AC'}
                strokeWidth="2"
                className={isFlowActive ? 'animate-flow-dash' : ''}
              />
              <path
                d="M2 60 C20 60, 20 100, 46 100"
                fill="none"
                stroke={isFlowActive ? '#16803C' : '#9AA2AC'}
                strokeWidth="2"
                className={isFlowActive ? 'animate-flow-dash' : ''}
              />
            </svg>
          </div>

          {/* Mobile / Tablet Flow Indicator */}
          <div className="flex lg:hidden items-center justify-center gap-1.5 py-0.5 text-[10px] font-mono text-[#404040]">
            <ArrowDown className={`w-3.5 h-3.5 ${isFlowActive ? 'text-[#16803C]' : 'text-[#808080]'}`} />
            <span>{isFlowActive ? 'PRZEKAZYWANIE ZADAŃ I WYNIKÓW' : 'ZESPÓŁ AGENTÓW'}</span>
          </div>

          {/* Assigned Agents Grid */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {dispatchedAgents.map((agent) => {
              const isWorking = agent.status === 'WORKING' || agent.status === 'DISPATCHED';
              const isDone = agent.status === 'COMPLETED';
              const isErr = agent.status === 'ERROR';

              return (
                <button
                  key={agent.id}
                  onClick={() => openAgentDetail(agent.id)}
                  className={`text-left win95-raised p-2.5 transition-colors hover:bg-[#FFFFFF] ${
                    isWorking
                      ? 'bg-[#FFFFFF] ring-2 ring-[#3478B8]'
                      : isDone
                      ? 'bg-[#F5FBF6]'
                      : isErr
                      ? 'bg-[#FDF4F4]'
                      : 'bg-[#EFEFEF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Cpu
                        className={`w-4 h-4 shrink-0 ${
                          isWorking
                            ? 'text-[#3478B8]'
                            : isDone
                            ? 'text-[#16803C]'
                            : isErr
                            ? 'text-[#C83B35]'
                            : 'text-[#525252]'
                        }`}
                      />
                      <span className="text-xs font-bold text-[#202020] truncate">
                        {agent.name}
                      </span>
                    </div>
                    <AgentStatusBadge status={agent.status} />
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2 flex items-center gap-2">
                    <div className="win95-progress-track flex-1">
                      <div
                        className="win95-progress-fill"
                        style={{ width: `${agent.progress}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-[#202020] w-8 text-right">
                      {agent.progress}%
                    </span>
                  </div>

                  {/* Current Operation or Partial Result */}
                  <div className="mt-1.5 text-[11px] text-[#404040] truncate">
                    {agent.activeOperations[0] || agent.lastResult}
                  </div>

                  {agent.intermediateResults[0] && (
                    <div className="mt-1.5 pt-1.5 border-t border-[#DCDCDC] flex items-center justify-between gap-2 text-[10px]">
                      <span className="font-mono text-[#525252] truncate">
                        {agent.intermediateResults[0].label}: {agent.intermediateResults[0].value}
                      </span>
                      <DataQualityBadge quality={agent.intermediateResults[0].quality} />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

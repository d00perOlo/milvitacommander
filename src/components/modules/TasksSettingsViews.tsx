import React, { useState } from 'react';
import { ClipboardCheck, Plus, RotateCcw, Settings } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { AgentId, ConnectionState, ModuleId, OperationalTask } from '../../types/milvita';
import { ConnectionTag, DemoModeNotice } from '../common/StatusBadges';
import { Win95Window } from '../common/Win95Window';
import {
  PL_AGENT_NAMES,
  PL_CONNECTION_LABELS,
  PL_PRIORITY_LABELS,
  PL_TASK_STATUS_LABELS,
} from '../../utils/labelsPl';

export const TasksView: React.FC = () => {
  const { tasks, toggleTaskStatus, addTask, agents } = useCommander();
  const [newTitle, setNewTitle] = useState('');
  const [newAgent, setNewAgent] = useState<AgentId>('PRODUCT_AGENT');
  const [newPriority, setNewPriority] = useState<OperationalTask['priority']>('HIGH');
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'AWAITING_APPROVAL' | 'DONE'>('ALL');

  const filtered = tasks.filter((t) => (filter === 'ALL' ? true : t.status === filter));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask(newTitle.trim(), 'TASKS' as ModuleId, newAgent, newPriority);
    setNewTitle('');
  };

  return (
    <div className="space-y-3">
      <DemoModeNotice contextLabel="ZADANIA — KOLEJKA ZADAŃ OPERACYJNYCH" />

      <Win95Window
        title="ZADANIA OPERACYJNE ZESPOŁU MILVITA"
        icon={<ClipboardCheck className="w-4 h-4" />}
        headerRight={
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="win95-sunken px-2 py-0.5 text-[11px] text-[#202020]"
          >
            <option value="ALL">Wszystkie</option>
            <option value="OPEN">{PL_TASK_STATUS_LABELS.OPEN}</option>
            <option value="IN_PROGRESS">{PL_TASK_STATUS_LABELS.IN_PROGRESS}</option>
            <option value="AWAITING_APPROVAL">{PL_TASK_STATUS_LABELS.AWAITING_APPROVAL}</option>
            <option value="DONE">{PL_TASK_STATUS_LABELS.DONE}</option>
          </select>
        }
      >
        <form
          onSubmit={handleAdd}
          className="win95-sunken p-2.5 bg-[#F6F6F6] mb-3 flex flex-wrap gap-2"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Dodaj nowe zadanie operacyjne..."
            className="win95-sunken w-full sm:flex-1 min-w-0 px-2.5 py-1.5 sm:py-1 text-xs"
          />
          <select
            value={newAgent}
            onChange={(e) => setNewAgent(e.target.value as AgentId)}
            className="win95-sunken flex-1 sm:flex-initial min-w-[140px] px-2 py-1.5 sm:py-1 text-xs"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            value={newPriority}
            onChange={(e) => setNewPriority(e.target.value as OperationalTask['priority'])}
            className="win95-sunken flex-1 sm:flex-initial min-w-[110px] px-2 py-1.5 sm:py-1 text-xs"
          >
            <option value="CRITICAL">{PL_PRIORITY_LABELS.CRITICAL}</option>
            <option value="HIGH">{PL_PRIORITY_LABELS.HIGH}</option>
            <option value="MEDIUM">{PL_PRIORITY_LABELS.MEDIUM}</option>
            <option value="LOW">{PL_PRIORITY_LABELS.LOW}</option>
          </select>
          <button type="submit" className="win95-btn-lime w-full sm:w-auto px-3 py-2 sm:py-1 text-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>Dodaj zadanie</span>
          </button>
        </form>

        <div className="win95-sunken bg-white">
          <div className="md:hidden divide-y divide-[#EAEAEA]">
            {filtered.map((t) => (
              <div key={`mob-task-${t.id}`} className="p-2.5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px]">
                  <span className="font-bold text-[#1B365D]">{t.id}</span>
                  <span
                    className={`font-bold ${
                      t.priority === 'CRITICAL'
                        ? 'text-[#C83B35]'
                        : t.priority === 'HIGH'
                        ? 'text-[#D99B20]'
                        : 'text-[#404040]'
                    }`}
                  >
                    {PL_PRIORITY_LABELS[t.priority]}
                  </span>
                </div>
                <div
                  className={`font-medium ${
                    t.status === 'DONE' ? 'line-through text-[#707070]' : 'text-[#202020]'
                  }`}
                >
                  {t.title}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono text-[10px] text-[#525252] tabular-nums">
                    {PL_AGENT_NAMES[t.assignedAgent]} · {t.dueDate} ·{' '}
                    <strong>{PL_TASK_STATUS_LABELS[t.status]}</strong>
                  </span>
                  <button
                    onClick={() => toggleTaskStatus(t.id)}
                    className="win95-btn px-2.5 py-1 text-[11px]"
                  >
                    Zmień status
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EFEFEF] border-b border-[#B0B0B0] font-mono text-[11px] text-[#404040]">
                  <th className="py-2 px-2.5">ID</th>
                  <th className="py-2 px-2.5">Zadanie</th>
                  <th className="py-2 px-2.5">Priorytet</th>
                  <th className="py-2 px-2.5">Termin</th>
                  <th className="py-2 px-2.5">Przypisany agent</th>
                  <th className="py-2 px-2.5">Status</th>
                  <th className="py-2 px-2.5">Akcja</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA]">
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 px-2.5 font-mono font-bold text-[#1B365D]">{t.id}</td>
                    <td
                      className={`py-2 px-2.5 font-medium ${
                        t.status === 'DONE' ? 'line-through text-[#707070]' : 'text-[#202020]'
                      }`}
                    >
                      {t.title}
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px] font-bold">
                      <span
                        className={
                          t.priority === 'CRITICAL'
                            ? 'text-[#C83B35]'
                            : t.priority === 'HIGH'
                            ? 'text-[#D99B20]'
                            : 'text-[#404040]'
                        }
                      >
                        {PL_PRIORITY_LABELS[t.priority]}
                      </span>
                    </td>
                    <td className="py-2 px-2.5 font-mono tabular-nums">{t.dueDate}</td>
                    <td className="py-2 px-2.5 font-mono text-[11px]">
                      {PL_AGENT_NAMES[t.assignedAgent]}
                    </td>
                    <td className="py-2 px-2.5 font-mono text-[11px] font-bold">
                      {PL_TASK_STATUS_LABELS[t.status]}
                    </td>
                    <td className="py-2 px-2.5">
                      <button
                        onClick={() => toggleTaskStatus(t.id)}
                        className="win95-btn px-2 py-0.5 text-[11px]"
                      >
                        Zmień status
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Win95Window>
    </div>
  );
};

interface SettingsViewProps {
  focus?: 'GENERAL' | 'INTEGRATIONS';
}

export const SettingsView: React.FC<SettingsViewProps> = ({ focus = 'GENERAL' }) => {
  const { connections, setConnectionState, resetDemoWorkspace, setActiveModule } = useCommander();
  const [resetDone, setResetDone] = useState(false);

  const states: ConnectionState[] = ['DEMO', 'ONLINE', 'OFFLINE', 'ERROR', 'UNKNOWN'];
  const adapters: { key: keyof typeof connections; label: string; desc: string }[] = [
    { key: 'system', label: 'Status systemu', desc: 'Rdzeń wykonawczy MILVITA COMMANDER' },
    { key: 'apiGateway', label: 'Brama API', desc: 'Brama REST / SSE (bez kluczy w przeglądarce)' },
    { key: 'make', label: 'Scenariusze Make', desc: 'Orkiestracja webhooków i scenariuszy workflow' },
    { key: 'airtable', label: 'Baza Airtable', desc: 'Dane operacyjne MASTER SKU, BOM, dostawcy' },
    { key: 'shopify', label: 'Sklep Shopify', desc: 'Zamówienia D2C i synchronizacja produktów' },
  ];

  return (
    <div className="space-y-3">
      <DemoModeNotice
        contextLabel={
          focus === 'INTEGRATIONS'
            ? 'INTEGRACJE — KONFIGURACJA POŁĄCZEŃ I ADAPTERÓW SYSTEMU'
            : 'USTAWIENIA OGÓLNE — KONFIGURACJA SYSTEMU, ADAPTERÓW I UPRAWNIEŃ'
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <Win95Window
          title="ADAPTERY INTEGRACJI I SYMULATOR POŁĄCZEŃ"
          icon={<Settings className="w-4 h-4" />}
          className={focus === 'INTEGRATIONS' ? 'ring-1 ring-[#1B365D]' : ''}
        >
          <div className="space-y-2.5">
            <p className="text-xs text-[#404040]">
              W trybie prototypowym możesz przełączać statusy poszczególnych połączeń (AKTYWNE / OFFLINE / DEMO / BŁĄD / NIEZNANY), aby przetestować zachowanie paska stanu i obsługę braku połączenia. Żadne klucze API nie są przechowywane we frontendzie.
            </p>
            <div className="win95-sunken bg-white divide-y divide-[#EAEAEA]">
              {adapters.map((ad) => {
                if (ad.key === 'lastSync') return null;
                const val = connections[ad.key];
                return (
                  <div
                    key={ad.key}
                    className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#202020]">{ad.label}</div>
                      <div className="text-[11px] text-[#525252]">{ad.desc}</div>
                    </div>
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <ConnectionTag state={val} />
                      <select
                        value={val}
                        onChange={(e) =>
                          setConnectionState(
                            ad.key as Exclude<keyof typeof connections, 'lastSync'>,
                            e.target.value as ConnectionState
                          )
                        }
                        className="win95-sunken px-2 py-1 text-[11px] font-mono"
                      >
                        {states.map((st) => (
                          <option key={st} value={st}>
                            {PL_CONNECTION_LABELS[st]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Win95Window>

        <Win95Window title="ARCHITEKTURA DOCELOWA I BEZPIECZEŃSTWO">
          <div className="space-y-3 text-xs">
            <div className="win95-sunken p-3 bg-[#141920] text-[#E6EDF3] font-mono text-[11px] space-y-1">
              <div className="text-[#84CC16] font-bold">SCHEMAT PRODUKCYJNY (GOTOWY):</div>
              <div>Frontend (MILVITA COMMANDER PWA)</div>
              <div>  ↓ HTTPS / SSE / WebSocket</div>
              <div>Brama API (Autoryzacja + Magazyn sekretów)</div>
              <div>  ↓ Webhook / REST</div>
              <div>Make (Orkiestrator przepływów)</div>
              <div>  ↓</div>
              <div>Airtable / Shopify / Agenci AI</div>
            </div>

            <div className="win95-sunken p-2.5 bg-white space-y-1.5">
              <div className="font-bold text-[#202020]">Uprawnienia i role (DEMO):</div>
              <div className="text-[11px] text-[#404040]">
                • <strong>Operator Zarządu</strong>: wydawanie poleceń, zatwierdzanie zmian MASTER SKU, cen, zakupów oraz ofert MON w Centrum Akceptacji.
              </div>
              <div className="text-[11px] text-[#404040]">
                • <strong>Agenci AI</strong>: wyłącznie tryb odczytu i przygotowania propozycji — brak prawa do autonomicznego zapisu krytycznego.
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModule('ROADMAP')}
                  className="win95-btn-primary px-3 py-1.5 text-xs"
                >
                  <span>Wykres Gantta P0–P2</span>
                </button>
                <button
                  onClick={() => {
                    resetDemoWorkspace();
                    setResetDone(true);
                    window.setTimeout(() => setResetDone(false), 3000);
                  }}
                  className="win95-btn px-3 py-1.5 text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resetuj dane DEMO w localStorage</span>
                </button>
              </div>
              {resetDone && (
                <span className="text-xs font-mono text-[#16803C] font-bold">
                  Przywrócono stan początkowy!
                </span>
              )}
            </div>
          </div>
        </Win95Window>
      </div>
    </div>
  );
};

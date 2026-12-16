import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { SAMPLE_COMMANDS } from '../../data/scenarios';
import { AgentId, ModuleId } from '../../types/milvita';
import {
  PL_AGENT_STATUS_LABELS,
  PL_EXECUTION_STATUS_LABELS,
  PL_VERIFICATION_STATUS_LABELS,
} from '../../utils/labelsPl';
import { NAV_ITEMS } from '../layout/navConfig';
import { IconTile, Win95IconName, Win95PixelIcon } from './Win95PixelIcon';

const PALETTE_RECENT_STORAGE_KEY = 'milvita_palette_recent_v1';
const MAX_RECENT_ITEMS = 5;

interface StoredRecentItem {
  kind: 'MODULE' | 'AGENT' | 'REPORT' | 'EXECUTION' | 'COMMAND';
  refId: string;
  label: string;
}

interface PaletteItem {
  id: string;
  recentEntry?: StoredRecentItem;
  section: 'RECENT' | 'MODULES' | 'AGENTS' | 'REPORTS' | 'EXECUTIONS' | 'COMMANDS';
  title: string;
  subtitle?: string;
  statusText?: string;
  statusTone?: 'GREEN' | 'BLUE' | 'AMBER' | 'RED' | 'NEUTRAL';
  hint: string;
  iconName: Win95IconName;
  onSelect: () => void;
}

function normalizePl(value: string): string {
  return value
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function readRecentStorage(): StoredRecentItem[] {
  try {
    const raw = localStorage.getItem(PALETTE_RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (x): x is StoredRecentItem =>
          x &&
          typeof x === 'object' &&
          typeof x.kind === 'string' &&
          typeof x.refId === 'string' &&
          typeof x.label === 'string'
      )
      .slice(0, MAX_RECENT_ITEMS);
  } catch {
    return [];
  }
}

function writeRecentStorage(items: StoredRecentItem[]): void {
  try {
    localStorage.setItem(PALETTE_RECENT_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_RECENT_ITEMS)));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function statusToneFromAgent(status: string): PaletteItem['statusTone'] {
  if (status === 'WORKING' || status === 'DISPATCHED') return 'BLUE';
  if (status === 'COMPLETED') return 'GREEN';
  if (status === 'WAITING_DATA') return 'AMBER';
  if (status === 'ERROR') return 'RED';
  return 'NEUTRAL';
}

function statusToneFromExec(status: string): PaletteItem['statusTone'] {
  if (status === 'COMPLETED') return 'GREEN';
  if (status === 'RUNNING' || status === 'VALIDATING') return 'BLUE';
  if (status === 'AWAITING_APPROVAL' || status === 'PAUSED') return 'AMBER';
  if (status === 'FAILED') return 'RED';
  return 'NEUTRAL';
}

function getAgentIcon(agentId: AgentId): Win95IconName {
  switch (agentId) {
    case 'PRODUCT_AGENT':
      return 'folder_open';
    case 'CFO_AGENT':
      return 'calculator';
    case 'SUPPLIER_AGENT':
      return 'briefcase';
    case 'COMPLIANCE_AGENT':
      return 'doc_search';
    case 'MARKET_AGENT':
      return 'globe';
    case 'SALES_AGENT':
      return 'inbox_globe';
    case 'PZP_MON_AGENT':
      return 'phone';
    case 'AUDITOR_AGENT':
      return 'gear_box';
    default:
      return 'network_pcs';
  }
}

interface CommandPaletteProps {
  open: boolean;
  initialQuery?: string;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  initialQuery = '',
  onClose,
}) => {
  const {
    agents,
    reports,
    executionHistory,
    setActiveModule,
    openAgentDetail,
    setSelectedReportId,
    setSelectedExecutionId,
    executeCommand,
    setGlobalSearch,
  } = useCommander();

  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentStored, setRecentStored] = useState<StoredRecentItem[]>(() => readRecentStorage());

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const optionRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Restore focus on close & capture focus on open
  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery(initialQuery);
      setActiveIndex(0);
      setRecentStored(readRecentStorage());
      const raf = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(raf);
    }
    return undefined;
  }, [open, initialQuery]);

  const handleClose = useCallback(() => {
    onClose();
    const prev = previousFocusRef.current;
    if (prev && typeof prev.focus === 'function') {
      window.requestAnimationFrame(() => {
        if (document.contains(prev)) {
          prev.focus();
        }
      });
    }
  }, [onClose]);

  const recordRecent = useCallback((entry?: StoredRecentItem) => {
    if (!entry) return;
    setRecentStored((prev) => {
      const filtered = prev.filter((item) => !(item.kind === entry.kind && item.refId === entry.refId));
      const next = [entry, ...filtered].slice(0, MAX_RECENT_ITEMS);
      writeRecentStorage(next);
      return next;
    });
  }, []);

  const runSelection = useCallback(
    (item: PaletteItem) => {
      recordRecent(item.recentEntry);
      setGlobalSearch('');
      item.onSelect();
      onClose();
    },
    [recordRecent, setGlobalSearch, onClose]
  );

  const buildModuleItem = useCallback(
    (mod: (typeof NAV_ITEMS)[number], section: PaletteItem['section']): PaletteItem => ({
      id: `${section}-mod-${mod.id}`,
      section,
      title: mod.label,
      subtitle: 'Moduł systemu MILVITA',
      hint: 'MODUŁ',
      iconName: mod.iconName,
      recentEntry: { kind: 'MODULE', refId: mod.id, label: mod.label },
      onSelect: () => setActiveModule(mod.id as ModuleId),
    }),
    [setActiveModule]
  );

  const normalizedQuery = useMemo(() => normalizePl(query), [query]);
  const trimmedQuery = query.trim();

  const { flatItems, groupedSections, hasStandardMatches } = useMemo(() => {
    const items: PaletteItem[] = [];

    if (!normalizedQuery) {
      // Empty phrase: Recent + Module shortcuts + Sample commands
      recentStored.forEach((rec) => {
        if (rec.kind === 'MODULE') {
          const mod = NAV_ITEMS.find((m) => m.id === rec.refId);
          if (mod) items.push(buildModuleItem(mod, 'RECENT'));
        } else if (rec.kind === 'AGENT') {
          const ag = agents.find((a) => a.id === rec.refId);
          if (ag) {
            items.push({
              id: `RECENT-ag-${ag.id}`,
              section: 'RECENT',
              title: ag.name,
              subtitle: ag.specialization,
              statusText: PL_AGENT_STATUS_LABELS[ag.status],
              statusTone: statusToneFromAgent(ag.status),
              hint: ag.code,
              iconName: getAgentIcon(ag.id),
              recentEntry: rec,
              onSelect: () => openAgentDetail(ag.id),
            });
          }
        } else if (rec.kind === 'REPORT') {
          const rep = reports.find((r) => r.id === rec.refId);
          if (rep) {
            items.push({
              id: `RECENT-rep-${rep.id}`,
              section: 'RECENT',
              title: rep.title,
              subtitle: `${rep.id} · ${rep.createdAt}`,
              statusText: PL_VERIFICATION_STATUS_LABELS[rep.verificationStatus],
              statusTone: rep.verificationStatus === 'VERIFIED' ? 'GREEN' : 'AMBER',
              hint: 'RAPORT',
              iconName: 'doc_chart',
              recentEntry: rec,
              onSelect: () => {
                setSelectedReportId(rep.id);
                setActiveModule('REPORTS');
              },
            });
          }
        } else if (rec.kind === 'EXECUTION') {
          const ex = executionHistory.find((e) => e.id === rec.refId);
          if (ex) {
            items.push({
              id: `RECENT-exe-${ex.id}`,
              section: 'RECENT',
              title: ex.command,
              subtitle: `${ex.id} · ${ex.startedAt}`,
              statusText: PL_EXECUTION_STATUS_LABELS[ex.status],
              statusTone: statusToneFromExec(ex.status),
              hint: 'WYKONANIE',
              iconName: 'clock',
              recentEntry: rec,
              onSelect: () => {
                setSelectedExecutionId(ex.id);
                setActiveModule('EXECUTION_HISTORY');
              },
            });
          }
        } else if (rec.kind === 'COMMAND') {
          items.push({
            id: `RECENT-cmd-${rec.refId}`,
            section: 'RECENT',
            title: rec.label,
            subtitle: 'Uruchom w Centrum Dowodzenia',
            hint: 'WYKONAJ',
            iconName: 'workstation',
            recentEntry: rec,
            onSelect: () => {
              setActiveModule('COMMAND_CENTER');
              void executeCommand(rec.label);
            },
          });
        }
      });

      NAV_ITEMS.forEach((mod) => {
        items.push(buildModuleItem(mod, 'MODULES'));
      });

      SAMPLE_COMMANDS.forEach((sc) => {
        items.push({
          id: `COMMANDS-sample-${sc.id}`,
          section: 'COMMANDS',
          title: sc.command,
          subtitle: sc.tag,
          hint: 'WYKONAJ',
          iconName: 'workstation',
          recentEntry: { kind: 'COMMAND', refId: sc.id, label: sc.command },
          onSelect: () => {
            setActiveModule('COMMAND_CENTER');
            void executeCommand(sc.command);
          },
        });
      });

      return {
        flatItems: items,
        groupedSections: groupItems(items),
        hasStandardMatches: true,
      };
    }

    // 1. MODUŁY (all 16)
    NAV_ITEMS.forEach((mod) => {
      const hay = normalizePl(`${mod.label} ${mod.keywords} ${mod.id}`);
      if (hay.includes(normalizedQuery)) {
        items.push(buildModuleItem(mod, 'MODULES'));
      }
    });

    // 2. AGENCI (8)
    agents.forEach((ag) => {
      const statusLabel = PL_AGENT_STATUS_LABELS[ag.status];
      const hay = normalizePl(`${ag.name} ${ag.code} ${ag.specialization} ${statusLabel} ${ag.currentTask ?? ''}`);
      if (hay.includes(normalizedQuery)) {
        items.push({
          id: `AGENTS-${ag.id}`,
          section: 'AGENTS',
          title: ag.name,
          subtitle: ag.currentTask || ag.specialization,
          statusText: statusLabel,
          statusTone: statusToneFromAgent(ag.status),
          hint: ag.code,
          iconName: getAgentIcon(ag.id),
          recentEntry: { kind: 'AGENT', refId: ag.id, label: ag.name },
          onSelect: () => openAgentDetail(ag.id),
        });
      }
    });

    // 3. RAPORTY
    reports.forEach((rep) => {
      const verLabel = PL_VERIFICATION_STATUS_LABELS[rep.verificationStatus];
      const hay = normalizePl(`${rep.id} ${rep.title} ${rep.summary} ${rep.sourceCommand} ${verLabel}`);
      if (hay.includes(normalizedQuery)) {
        items.push({
          id: `REPORTS-${rep.id}`,
          section: 'REPORTS',
          title: rep.title,
          subtitle: `${rep.id} · ${rep.createdAt}`,
          statusText: verLabel,
          statusTone:
            rep.verificationStatus === 'VERIFIED'
              ? 'GREEN'
              : rep.verificationStatus === 'CONFLICT_DETECTED'
              ? 'RED'
              : 'AMBER',
          hint: rep.id,
          iconName: 'doc_chart',
          recentEntry: { kind: 'REPORT', refId: rep.id, label: rep.title },
          onSelect: () => {
            setSelectedReportId(rep.id);
            setActiveModule('REPORTS');
          },
        });
      }
    });

    // 4. WYKONANIA
    executionHistory.slice(0, 12).forEach((ex) => {
      const stLabel = PL_EXECUTION_STATUS_LABELS[ex.status];
      const hay = normalizePl(`${ex.id} ${ex.command} ${ex.summaryResult} ${ex.intent} ${stLabel}`);
      if (hay.includes(normalizedQuery)) {
        items.push({
          id: `EXECUTIONS-${ex.id}`,
          section: 'EXECUTIONS',
          title: ex.command,
          subtitle: `${ex.id} · ${ex.startedAt}`,
          statusText: stLabel,
          statusTone: statusToneFromExec(ex.status),
          hint: ex.id,
          iconName: 'clock',
          recentEntry: { kind: 'EXECUTION', refId: ex.id, label: ex.command },
          onSelect: () => {
            setSelectedExecutionId(ex.id);
            setActiveModule('EXECUTION_HISTORY');
          },
        });
      }
    });

    // 5. POLECENIA (SAMPLE_COMMANDS + custom run option)
    SAMPLE_COMMANDS.forEach((sc) => {
      const hay = normalizePl(`${sc.command} ${sc.tag}`);
      if (hay.includes(normalizedQuery)) {
        items.push({
          id: `COMMANDS-sample-${sc.id}`,
          section: 'COMMANDS',
          title: sc.command,
          subtitle: sc.tag,
          hint: 'WYKONAJ',
          iconName: 'workstation',
          recentEntry: { kind: 'COMMAND', refId: sc.id, label: sc.command },
          onSelect: () => {
            setActiveModule('COMMAND_CENTER');
            void executeCommand(sc.command);
          },
        });
      }
    });

    const standardMatchesCount = items.length;

    items.push({
      id: `COMMANDS-custom`,
      section: 'COMMANDS',
      title: `Uruchom jako polecenie: „${trimmedQuery}”`,
      subtitle: 'Wyślij bezpośrednio do Orkiestratora i przejdź do Centrum Dowodzenia',
      hint: 'ENTER',
      iconName: 'workstation',
      recentEntry: {
        kind: 'COMMAND',
        refId: `custom:${normalizePl(trimmedQuery)}`,
        label: trimmedQuery,
      },
      onSelect: () => {
        setActiveModule('COMMAND_CENTER');
        void executeCommand(trimmedQuery);
      },
    });

    return {
      flatItems: items,
      groupedSections: groupItems(items),
      hasStandardMatches: standardMatchesCount > 0,
    };
  }, [
    normalizedQuery,
    trimmedQuery,
    recentStored,
    agents,
    reports,
    executionHistory,
    buildModuleItem,
    openAgentDetail,
    setSelectedReportId,
    setActiveModule,
    setSelectedExecutionId,
    executeCommand,
  ]);

  // Clamp activeIndex when filtered list shrinks
  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery, open]);

  const safeActiveIndex = flatItems.length === 0 ? -1 : Math.min(activeIndex, flatItems.length - 1);
  const activeItem = safeActiveIndex >= 0 ? flatItems[safeActiveIndex] : undefined;

  // Scroll selected item into view while respecting prefers-reduced-motion
  useEffect(() => {
    if (!open || !activeItem) return;
    const el = optionRefs.current[activeItem.id];
    if (!el) return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [open, activeItem]);

  // Focus trap + Escape + Arrow navigation inside modal
  const handleDialogKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleClose();
      return;
    }

    if (e.key === 'Tab') {
      const container = dialogRef.current;
      if (!container) return;
      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(
          'input:not(:disabled), button:not(:disabled), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatItems.length);
      return;
    }

    if (e.key === 'ArrowUp') {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
      return;
    }

    if (e.key === 'Home') {
      if (flatItems.length === 0) return;
      if (document.activeElement === inputRef.current && query.length > 0) return;
      e.preventDefault();
      setActiveIndex(0);
      return;
    }

    if (e.key === 'End') {
      if (flatItems.length === 0) return;
      if (document.activeElement === inputRef.current && query.length > 0) return;
      e.preventDefault();
      setActiveIndex(flatItems.length - 1);
      return;
    }

    if (e.key === 'Enter' && activeItem) {
      const activeEl = document.activeElement;
      const isCloseOrClearBtn =
        activeEl instanceof HTMLButtonElement && activeEl.dataset.paletteAction !== 'option';
      if (isCloseOrClearBtn) return;

      e.preventDefault();
      runSelection(activeItem);
    }
  };

  if (!open) return null;

  const toneBadgeClass = (tone?: PaletteItem['statusTone']) => {
    switch (tone) {
      case 'GREEN':
        return 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]';
      case 'BLUE':
        return 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]';
      case 'AMBER':
        return 'bg-[#FDF5E6] text-[#946300] border-[#D99B20]';
      case 'RED':
        return 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]';
      default:
        return 'bg-[#EAEAEA] text-[#404040] border-[#A8A8A8]';
    }
  };

  let runningFlatIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-start justify-center p-0 sm:pt-[9vh] sm:px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-palette-title"
        onKeyDown={handleDialogKeyDown}
        className="win95-window w-full sm:max-w-2xl max-h-[88vh] sm:max-h-[78vh] flex flex-col rounded-none sm:rounded-[3px]"
      >
        {/* Windows 95 Titlebar */}
        <div className="win95-titlebar px-2.5 py-1.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Win95PixelIcon name="doc_search" size={16} />
            <h2 id="command-palette-title" className="text-xs sm:text-[13px] font-bold tracking-wide truncate">
              SZUKAJ I URUCHOM
            </h2>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="hidden sm:inline font-mono text-[10px] text-white/80">
              Ctrl+K · / · Esc
            </span>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Zamknij paletę poleceń"
              className="win95-btn px-1.5 py-0.5 text-[10px] text-[#202020]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Search Input Top Strip */}
        <div className="p-2.5 bg-[#E8E8E8] border-b border-[#B8B8B8] shrink-0">
          <div className="win95-sunken bg-white flex items-center gap-2 px-2.5 py-1.5">
            <Search className="w-4 h-4 text-[#1B365D] shrink-0" />
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="command-palette-listbox"
              aria-autocomplete="list"
              aria-activedescendant={activeItem ? `palette-opt-${activeItem.id}` : undefined}
              aria-label="Wpisz nazwę modułu, agenta, raportu lub polecenie"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setGlobalSearch(e.target.value);
              }}
              placeholder="Szukaj modułu, agenta, raportu, wykonania lub wpisz polecenie..."
              className="w-full bg-transparent text-xs sm:text-sm text-[#202020] placeholder-[#707070] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setGlobalSearch('');
                  inputRef.current?.focus();
                }}
                className="win95-btn px-2 py-0.5 text-[10px] font-mono shrink-0"
              >
                WYCZYŚĆ
              </button>
            )}
          </div>
        </div>

        {/* Empty-results helper notice while preserving Enter-to-run option */}
        {normalizedQuery && !hasStandardMatches && (
          <div className="px-3 py-2 bg-[#FFFDF5] border-b border-[#D99B20] text-xs text-[#7A5200] font-medium shrink-0">
            Brak wyników. Naciśnij Enter, aby uruchomić jako polecenie.
          </div>
        )}

        {/* Grouped Listbox */}
        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label="Wyniki palety poleceń"
          className="flex-1 overflow-y-auto bg-white p-1.5 space-y-2"
        >
          {groupedSections.map((group) => (
            <div key={group.key} className="space-y-0.5">
              <div className="px-2 py-1 bg-[#EFEFEF] border-y border-[#DCDCDC] text-[10px] font-mono font-bold text-[#404040] tracking-wider flex items-center justify-between">
                <span>{group.title}</span>
                <span className="tabular-nums text-[#606060]">{group.items.length}</span>
              </div>

              {group.items.map((item) => {
                runningFlatIndex += 1;
                const idx = runningFlatIndex;
                const isSelected = idx === safeActiveIndex;

                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      optionRefs.current[item.id] = el;
                    }}
                    id={`palette-opt-${item.id}`}
                    data-palette-action="option"
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => runSelection(item)}
                    className={`w-full text-left px-2 py-1.5 rounded-[2px] flex items-center justify-between gap-2.5 text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1B365D] text-white'
                        : 'bg-white text-[#202020] hover:bg-[#F2F6FA]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <IconTile name={item.iconName} size={14} active={isSelected} />
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{item.title}</div>
                        {item.subtitle && (
                          <div
                            className={`text-[10px] truncate ${
                              isSelected ? 'text-white/80' : 'text-[#525252]'
                            }`}
                          >
                            {item.subtitle}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {item.statusText && (
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border rounded-[2px] ${
                            isSelected
                              ? 'bg-[#122643] text-[#84CC16] border-[#4A74B0]'
                              : toneBadgeClass(item.statusTone)
                          }`}
                        >
                          {item.statusText}
                        </span>
                      )}
                      <span
                        className={`px-1.5 py-0.5 text-[10px] font-mono rounded-[2px] border ${
                          isSelected
                            ? 'bg-[#84CC16] text-[#172604] border-[#3F6212] font-bold'
                            : 'bg-[#F0F0F0] text-[#525252] border-[#C8C8C8]'
                        }`}
                      >
                        {item.hint}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer keyboard hints */}
        <div className="px-2.5 py-1.5 bg-[#E8E8E8] border-t border-[#B8B8B8] flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono text-[#525252] shrink-0">
          <div className="flex items-center gap-3">
            <span>↑/↓ Wybierz</span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="w-3 h-3" />
              Enter Otwórz / Wykonaj
            </span>
            <span>Esc Zamknij</span>
          </div>
          <span className="text-[#1B365D] font-semibold">MILVITA COMMANDER</span>
        </div>
      </div>
    </div>
  );
};

const SECTION_TITLES: Record<PaletteItem['section'], string> = {
  RECENT: 'OSTATNIO UŻYWANE',
  MODULES: 'MODUŁY',
  AGENTS: 'AGENCI',
  REPORTS: 'RAPORTY',
  EXECUTIONS: 'WYKONANIA',
  COMMANDS: 'POLECENIA',
};

const SECTION_ORDER: PaletteItem['section'][] = [
  'RECENT',
  'MODULES',
  'AGENTS',
  'REPORTS',
  'EXECUTIONS',
  'COMMANDS',
];

function groupItems(items: PaletteItem[]) {
  return SECTION_ORDER.map((key) => ({
    key,
    title: SECTION_TITLES[key],
    items: items.filter((item) => item.section === key),
  })).filter((g) => g.items.length > 0);
}

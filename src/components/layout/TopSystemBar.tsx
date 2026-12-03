import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Cpu, Menu, Search, User, X } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { ConnectionTag } from '../common/StatusBadges';
import { PWAInstallButton } from '../common/PWAWidgets';
import { ModuleId } from '../../types/milvita';

interface TopSystemBarProps {
  onToggleMobileNav: () => void;
  mobileNavOpen: boolean;
}

export const TopSystemBar: React.FC<TopSystemBarProps> = ({
  onToggleMobileNav,
  mobileNavOpen,
}) => {
  const {
    connections,
    agents,
    globalSearch,
    setGlobalSearch,
    setActiveModule,
    products,
    reports,
    suppliers,
    tenders,
    openAgentDetail,
    setSelectedReportId,
    notifications,
    markAllNotificationsRead,
  } = useCommander();

  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setSearchFocused(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeAgentsCount = agents.filter(
    (a) => a.status === 'WORKING' || a.status === 'DISPATCHED' || a.status === 'WAITING_DATA'
  ).length;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const searchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (q.length < 2) return [];

    const items: { label: string; sub: string; action: () => void }[] = [];

    products.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.masterSku.toLowerCase().includes(q)) {
        items.push({
          label: `${p.masterSku} — ${p.name}`,
          sub: 'PRODUCTS',
          action: () => setActiveModule('PRODUCTS'),
        });
      }
    });

    agents.forEach((a) => {
      if (a.name.toLowerCase().includes(q) || a.specialization.toLowerCase().includes(q)) {
        items.push({
          label: a.name,
          sub: 'AI AGENTS',
          action: () => {
            setActiveModule('AI_AGENTS');
            openAgentDetail(a.id);
          },
        });
      }
    });

    reports.forEach((r) => {
      if (r.title.toLowerCase().includes(q) || r.id.toLowerCase().includes(q)) {
        items.push({
          label: `${r.id}: ${r.title}`,
          sub: 'REPORTS',
          action: () => {
            setSelectedReportId(r.id);
            setActiveModule('REPORTS');
          },
        });
      }
    });

    suppliers.forEach((s) => {
      if (s.name.toLowerCase().includes(q)) {
        items.push({
          label: s.name,
          sub: 'SUPPLIERS',
          action: () => setActiveModule('SUPPLIERS'),
        });
      }
    });

    tenders.forEach((t) => {
      if (t.referenceNumber.toLowerCase().includes(q) || t.title.toLowerCase().includes(q)) {
        items.push({
          label: `${t.referenceNumber} — ${t.authority}`,
          sub: 'PROCUREMENT / MON',
          action: () => setActiveModule('PROCUREMENT_MON'),
        });
      }
    });

    if (
      'knowledge center baza wiedzy dokumenty pdf docx txt gemini file search'.includes(q) ||
      q.includes('wiedza') ||
      q.includes('dokum') ||
      q.includes('pdf')
    ) {
      items.push({
        label: 'Knowledge Center — Baza wiedzy i dokumenty PDF / DOCX / TXT',
        sub: 'KNOWLEDGE CENTER',
        action: () => setActiveModule('KNOWLEDGE_CENTER'),
      });
    }

    return items.slice(0, 7);
  }, [
    globalSearch,
    products,
    agents,
    reports,
    suppliers,
    tenders,
    setActiveModule,
    openAgentDetail,
    setSelectedReportId,
  ]);

  const dateText = now.toLocaleDateString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeText = now.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const navigateFromNotif = (mod?: ModuleId) => {
    if (mod) setActiveModule(mod);
    setNotifOpen(false);
  };

  return (
    <header className="win95-raised px-2.5 sm:px-3 py-1.5 flex items-center justify-between gap-2 sm:gap-4 shrink-0 z-30 relative">
      {/* Left: Mobile toggle + Brand */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          onClick={onToggleMobileNav}
          className="lg:hidden win95-btn p-1.5"
          aria-label="Otwórz menu nawigacji"
        >
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>

        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-[#1B365D] border border-[#0C1B33] flex items-center justify-center rounded-[2px] shrink-0">
            <span className="text-[#84CC16] font-mono font-bold text-xs">M</span>
          </div>
          <span className="text-xs sm:text-sm font-bold tracking-wide text-[#202020] whitespace-nowrap">
            MILVITA COMMANDER
          </span>
        </div>
      </div>

      {/* Center: Global Search */}
      <div className="relative flex-1 max-w-md hidden md:block">
        <div className="win95-sunken flex items-center px-2 py-1 gap-1.5">
          <Search className="w-3.5 h-3.5 text-[#525252] shrink-0" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
            placeholder="Szukaj SKU, agentów, raportów, przetargów..."
            className="w-full bg-transparent text-xs text-[#202020] placeholder-[#707070] focus:outline-none"
          />
          {globalSearch && (
            <button
              onClick={() => setGlobalSearch('')}
              className="text-[#525252] hover:text-[#202020] text-[10px] font-mono"
            >
              CLR
            </button>
          )}
        </div>

        {searchFocused && searchResults.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 win95-window z-50 p-1">
            {searchResults.map((res, idx) => (
              <button
                key={idx}
                onMouseDown={() => {
                  res.action();
                  setGlobalSearch('');
                }}
                className="w-full text-left px-2.5 py-1.5 hover:bg-[#1B365D] hover:text-white flex items-center justify-between gap-2 text-xs rounded-[2px]"
              >
                <span className="truncate font-medium">{res.label}</span>
                <span className="text-[10px] font-mono opacity-75 shrink-0">{res.sub}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: Mobile Search toggle, Connection, Active Agents, PWA, Notifications, Clock, User */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          onClick={() => setMobileSearchOpen((v) => !v)}
          className="md:hidden win95-btn p-1.5"
          aria-label="Szukaj w systemie"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <div className="hidden sm:flex items-center gap-1.5">
          <ConnectionTag state={connections.system} />
        </div>

        <button
          onClick={() => setActiveModule('AI_AGENTS')}
          className="win95-btn px-2 py-1 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0"
          title="Aktywni agenci AI"
        >
          <Cpu className={`w-3.5 h-3.5 ${activeAgentsCount > 0 ? 'text-[#16803C]' : 'text-[#525252]'}`} />
          <span className="hidden sm:inline">Agenci:</span>
          <span>
            {activeAgentsCount}/{agents.length}
          </span>
        </button>

        <PWAInstallButton />

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            className="win95-btn px-2 py-1 text-[11px] relative"
            aria-label="Powiadomienia systemowe"
          >
            <Bell className="w-3.5 h-3.5" />
            {unreadCount > 0 && (
              <span className="px-1 bg-[#C83B35] text-white font-mono text-[10px] rounded-[2px] tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-1 w-80 win95-window z-50">
              <div className="win95-titlebar px-2.5 py-1 flex items-center justify-between">
                <span className="text-xs font-bold">Powiadomienia ({notifications.length})</span>
                <button
                  onClick={markAllNotificationsRead}
                  className="text-[10px] underline hover:text-[#84CC16]"
                >
                  Oznacz przeczytane
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-[#D0D0D0] bg-white">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => navigateFromNotif(n.targetModule)}
                    className={`w-full text-left p-2.5 hover:bg-[#F2F5F8] transition-colors ${
                      n.read ? 'opacity-75' : 'bg-[#FFFDF5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#202020] truncate">{n.title}</span>
                      <span className="text-[10px] font-mono text-[#525252] shrink-0">
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#404040] mt-0.5">{n.message}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Date & Time */}
        <div className="hidden xl:flex win95-sunken px-2 py-1 items-center gap-1.5 font-mono text-[11px] tabular-nums text-[#202020] shrink-0">
          <span>{dateText}</span>
          <span className="text-[#808080]">|</span>
          <span className="font-semibold">{timeText}</span>
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="win95-btn px-2 py-1 text-[11px] whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-[#1B365D]" />
            <span className="hidden sm:inline">Operator</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full mt-1 w-60 win95-window z-50 p-2.5 text-xs space-y-2">
              <div className="font-bold text-[#202020]">Operator Zarządu MILVITA</div>
              <div className="text-[11px] text-[#525252] font-mono">Rola: SUPER_ADMIN (DEMO)</div>
              <div className="border-t border-[#C0C0C0] pt-2 flex justify-between items-center">
                <button
                  onClick={() => {
                    setActiveModule('SETTINGS');
                    setProfileOpen(false);
                  }}
                  className="win95-btn px-2.5 py-1 text-[11px]"
                >
                  Ustawienia
                </button>
                <button
                  onClick={() => setProfileOpen(false)}
                  className="win95-btn px-2.5 py-1 text-[11px]"
                >
                  Zamknij
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Global Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden absolute left-0 right-0 top-full win95-window z-40 p-2 space-y-1.5">
          <div className="win95-sunken flex items-center px-2 py-1 gap-1.5">
            <Search className="w-3.5 h-3.5 text-[#525252] shrink-0" />
            <input
              type="text"
              autoFocus
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Szukaj SKU, agentów, raportów, przetargów..."
              className="w-full bg-transparent text-xs text-[#202020] placeholder-[#707070] focus:outline-none"
            />
            <button
              onClick={() => {
                setGlobalSearch('');
                setMobileSearchOpen(false);
              }}
              className="text-[#525252] hover:text-[#202020] text-[10px] font-mono"
            >
              Zamknij
            </button>
          </div>
          {searchResults.length > 0 && (
            <div className="win95-sunken bg-white divide-y divide-[#EAEAEA] max-h-60 overflow-y-auto">
              {searchResults.map((res, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    res.action();
                    setGlobalSearch('');
                    setMobileSearchOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 hover:bg-[#1B365D] hover:text-white flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate font-medium">{res.label}</span>
                  <span className="text-[10px] font-mono opacity-75 shrink-0">{res.sub}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};

import React, { useEffect, useState } from 'react';
import { Menu, Search, User, X } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { ModuleId } from '../../types/milvita';
import { PWAInstallButton } from '../common/PWAWidgets';
import { ConnectionTag } from '../common/StatusBadges';
import { Win95PixelIcon } from '../common/Win95PixelIcon';
import { PL_ROLE_LABELS } from '../../utils/labelsPl';

interface TopSystemBarProps {
  onToggleMobileNav: () => void;
  mobileNavOpen: boolean;
  onOpenCommandPalette: () => void;
}

export const TopSystemBar: React.FC<TopSystemBarProps> = ({
  onToggleMobileNav,
  mobileNavOpen,
  onOpenCommandPalette,
}) => {
  const {
    connections,
    agents,
    globalSearch,
    setGlobalSearch,
    setActiveModule,
    notifications,
    markAllNotificationsRead,
    knowledgeUser,
  } = useCommander();

  const [now, setNow] = useState(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeAgentsCount = agents.filter(
    (a) => a.status === 'WORKING' || a.status === 'DISPATCHED' || a.status === 'WAITING_DATA'
  ).length;

  const unreadCount = notifications.filter((n) => !n.read).length;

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
    <header className="win95-raised px-2.5 sm:px-3 py-1 flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-30 relative">
      {/* Left: Mobile toggle + Brand */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          onClick={onToggleMobileNav}
          className="lg:hidden win95-btn p-1"
          aria-label="Otwórz menu nawigacji"
        >
          {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setActiveModule('OVERVIEW')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 cursor-pointer"
          title="Przejdź do Przeglądu"
        >
          <div className="w-6 h-6 bg-[#1B365D] border border-[#0C1B33] flex items-center justify-center rounded-[2px] shrink-0">
            <span className="text-[#84CC16] font-mono font-bold text-xs">M</span>
          </div>
          <Win95PixelIcon name="workstation" size={16} className="hidden sm:inline-block" />
          <span className="text-xs sm:text-[13px] font-bold tracking-wide text-[#202020]">
            MILVITA COMMANDER
          </span>
        </button>
      </div>

      {/* Center: Compact Global Search linked to Command Palette */}
      <div className="relative flex-1 max-w-sm hidden md:block">
        <div className="win95-sunken flex items-center px-2 py-0.5 gap-1.5">
          <Search className="w-3.5 h-3.5 text-[#525252] shrink-0" />
          <input
            type="text"
            value={globalSearch}
            onClick={onOpenCommandPalette}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              onOpenCommandPalette();
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onOpenCommandPalette();
              }
            }}
            placeholder="Szukaj i uruchom (Ctrl+K lub /)..."
            aria-label="Szukaj i uruchom w palecie poleceń"
            className="w-full bg-transparent text-xs text-[#202020] placeholder-[#707070] focus:outline-none cursor-pointer"
          />
          {globalSearch ? (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              className="text-[#525252] hover:text-[#202020] text-[10px] font-mono shrink-0"
            >
              WYCZYŚĆ
            </button>
          ) : (
            <kbd className="px-1 py-0.5 bg-[#E8E8E8] border border-[#B8B8B8] rounded-[2px] text-[9px] font-mono text-[#404040] shrink-0">
              Ctrl+K
            </kbd>
          )}
        </div>

      </div>

      {/* Right: Status, Active Agents, PWA, Notifications, Clock, Operator */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="md:hidden win95-btn p-1"
          aria-label="Szukaj i uruchom"
          title="Szukaj i uruchom"
        >
          <Search className="w-3.5 h-3.5" />
        </button>

        <div className="hidden sm:flex items-center">
          <ConnectionTag state={connections.system} />
        </div>

        <button
          onClick={() => setActiveModule('AI_AGENTS')}
          className="win95-btn px-2 py-0.5 text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0"
          title="Przegląd zespołu 8 agentów AI"
        >
          <Win95PixelIcon name="network_pcs" size={14} />
          <span className="hidden sm:inline">Agenci:</span>
          <span className={activeAgentsCount > 0 ? 'text-[#16803C] font-bold' : ''}>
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
            className="win95-btn px-2 py-0.5 text-[11px] relative whitespace-nowrap shrink-0"
            aria-label="Powiadomienia systemowe"
          >
            <Win95PixelIcon name="megaphone" size={14} />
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

        {/* Compact Workstation Clock */}
        <div className="hidden xl:flex win95-sunken px-2 py-0.5 items-center gap-1 font-mono text-[11px] tabular-nums text-[#202020] shrink-0">
          <Win95PixelIcon name="clock" size={13} />
          <span className="font-semibold">{timeText}</span>
        </div>

        {/* Operator Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            className="win95-btn px-2 py-0.5 text-[11px] whitespace-nowrap shrink-0"
          >
            <User className="w-3.5 h-3.5 text-[#1B365D]" />
            <span className="hidden sm:inline">
              {knowledgeUser ? knowledgeUser.username : 'Operator'}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full mt-1 w-64 win95-window z-50 p-2.5 text-xs space-y-2">
              <div className="font-bold text-[#202020]">Operator Zarządu MILVITA</div>
              <div className="text-[11px] text-[#525252] font-mono">
                Sesja:{' '}
                {knowledgeUser
                  ? `${knowledgeUser.username} (${PL_ROLE_LABELS[knowledgeUser.role]})`
                  : 'TRYB DEMO'}
              </div>
              <div className="border-t border-[#C0C0C0] pt-2 flex justify-between items-center gap-1.5">
                <button
                  onClick={() => {
                    setActiveModule('KNOWLEDGE_CENTER');
                    setProfileOpen(false);
                  }}
                  className="win95-btn px-2 py-1 text-[11px]"
                >
                  Baza wiedzy
                </button>
                <button
                  onClick={() => {
                    setActiveModule('SETTINGS');
                    setProfileOpen(false);
                  }}
                  className="win95-btn px-2 py-1 text-[11px]"
                >
                  Ustawienia
                </button>
                <button
                  onClick={() => setProfileOpen(false)}
                  className="win95-btn px-2 py-1 text-[11px]"
                >
                  Zamknij
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

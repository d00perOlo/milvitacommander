import React from 'react';
import { RefreshCw } from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import { ConnectionTag } from '../common/StatusBadges';

export const BottomStatusBar: React.FC = () => {
  const { connections, syncNow } = useCommander();

  return (
    <footer className="win95-raised px-2 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] shrink-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="win95-sunken px-1.5 py-0.5 flex items-center gap-1">
          <span className="font-semibold text-[#404040]">System:</span>
          <ConnectionTag state={connections.system} />
        </div>
        <div className="win95-sunken px-1.5 py-0.5 flex items-center gap-1">
          <span className="font-semibold text-[#404040]">API:</span>
          <ConnectionTag state={connections.apiGateway} />
        </div>
        <div className="win95-sunken px-1.5 py-0.5 flex items-center gap-1">
          <span className="font-semibold text-[#404040]">Make:</span>
          <ConnectionTag state={connections.make} />
        </div>
        <div className="win95-sunken px-1.5 py-0.5 flex items-center gap-1">
          <span className="font-semibold text-[#404040]">Airtable:</span>
          <ConnectionTag state={connections.airtable} />
        </div>
        <div className="win95-sunken px-1.5 py-0.5 flex items-center gap-1">
          <span className="font-semibold text-[#404040]">Shopify:</span>
          <ConnectionTag state={connections.shopify} />
        </div>
      </div>

      <div className="flex items-center gap-2 ml-auto">
        <div className="win95-sunken px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#202020]">
          Ostatnia sync: {connections.lastSync}
        </div>
        <button
          onClick={syncNow}
          className="win95-btn px-2 py-0.5 text-[11px]"
          title="Odśwież migawkę DEMO"
        >
          <RefreshCw className="w-3 h-3" />
          <span className="hidden sm:inline">Sync</span>
        </button>
      </div>
    </footer>
  );
};

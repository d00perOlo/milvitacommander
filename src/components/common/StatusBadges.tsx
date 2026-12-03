import React from 'react';
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  CircleHelp,
  Database,
  FileWarning,
  Info,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { AgentRuntimeStatus, ConnectionState, DataQualityTag } from '../../types/milvita';

export const ConnectionTag: React.FC<{ state: ConnectionState; label?: string }> = ({
  state,
  label,
}) => {
  const styles: Record<ConnectionState, { cls: string; icon: React.ReactNode }> = {
    ONLINE: {
      cls: 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]',
      icon: <Wifi className="w-3 h-3 shrink-0" />,
    },
    DEMO: {
      cls: 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]',
      icon: <Database className="w-3 h-3 shrink-0" />,
    },
    OFFLINE: {
      cls: 'bg-[#EFEFEF] text-[#525252] border-[#808080]',
      icon: <WifiOff className="w-3 h-3 shrink-0" />,
    },
    ERROR: {
      cls: 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]',
      icon: <XCircle className="w-3 h-3 shrink-0" />,
    },
    UNKNOWN: {
      cls: 'bg-[#FDF5E6] text-[#9A6700] border-[#D99B20]',
      icon: <CircleHelp className="w-3 h-3 shrink-0" />,
    },
  };

  const cfg = styles[state];
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[11px] font-mono font-semibold border rounded-[2px] whitespace-nowrap shrink-0 ${cfg.cls}`}
    >
      {cfg.icon}
      {label ? <span>{label}:</span> : null}
      <span>{state}</span>
    </span>
  );
};

export const AgentStatusBadge: React.FC<{ status: AgentRuntimeStatus }> = ({ status }) => {
  const cls =
    status === 'WORKING' || status === 'DISPATCHED' || status === 'WAITING_DATA'
      ? 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]'
      : status === 'COMPLETED'
      ? 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]'
      : status === 'ERROR'
      ? 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]'
      : 'bg-[#E4E4E4] text-[#404040] border-[#A0A0A0]';

  return (
    <span
      className={`px-1.5 py-0.5 text-[10px] font-mono font-bold rounded-[2px] border shrink-0 whitespace-nowrap ${cls}`}
    >
      {status}
    </span>
  );
};

export const DataQualityBadge: React.FC<{ quality: DataQualityTag }> = ({ quality }) => {
  const map: Record<DataQualityTag, { cls: string; icon: React.ReactNode; title: string }> = {
    VERIFIED: {
      cls: 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]',
      icon: <CheckCircle2 className="w-3 h-3 shrink-0" />,
      title: 'Potwierdzone źródłem referencyjnym',
    },
    CALCULATED: {
      cls: 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]',
      icon: <Calculator className="w-3 h-3 shrink-0" />,
      title: 'Wynik obliczenia deterministycznego',
    },
    INFERRED: {
      cls: 'bg-[#FDF5E6] text-[#946300] border-[#D99B20]',
      icon: <Info className="w-3 h-3 shrink-0" />,
      title: 'Wniosek lub estymacja — nie traktować jako fakt bez dowodu',
    },
    MISSING: {
      cls: 'bg-[#F0F0F0] text-[#404040] border-[#737373]',
      icon: <FileWarning className="w-3 h-3 shrink-0" />,
      title: 'Brak wymaganego dokumentu lub rekordu',
    },
    CONFLICT: {
      cls: 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]',
      icon: <AlertTriangle className="w-3 h-3 shrink-0" />,
      title: 'Wykryto sprzeczne informacje między źródłami',
    },
  };

  const item = map[quality];
  return (
    <span
      title={item.title}
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-semibold border rounded-[2px] whitespace-nowrap shrink-0 ${item.cls}`}
    >
      {item.icon}
      <span>{quality}</span>
    </span>
  );
};

export const DemoModeNotice: React.FC<{ contextLabel: string }> = ({ contextLabel }) => (
  <div className="win95-sunken px-2.5 py-1.5 flex items-center justify-between gap-3 bg-[#F6F9FC] text-xs">
    <div className="flex items-center gap-2 min-w-0">
      <span className="px-1.5 py-0.5 bg-[#1B365D] text-[#84CC16] font-mono text-[10px] font-bold rounded-[2px] shrink-0">
        DEMO
      </span>
      <span className="text-[#202020] truncate">
        {contextLabel} — dane i przepływy symulowane lokalnie (brak aktywnych kluczy API Make/Airtable/Shopify).
      </span>
    </div>
  </div>
);

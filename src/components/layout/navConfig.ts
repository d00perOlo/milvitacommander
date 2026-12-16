import { ModuleId } from '../../types/milvita';
import { Win95IconName } from '../common/Win95PixelIcon';
import { PL_MODULE_LABELS } from '../../utils/labelsPl';

export interface NavItemConfig {
  id: ModuleId;
  label: string;
  iconName: Win95IconName;
  group: 'CORE' | 'OPERATIONS' | 'SYSTEM';
  keywords: string;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'OVERVIEW',
    label: PL_MODULE_LABELS.OVERVIEW,
    iconName: 'win95_window',
    group: 'CORE',
    keywords: 'przeglad ekran glowny dashboard start podsumowanie',
  },
  {
    id: 'COMMAND_CENTER',
    label: PL_MODULE_LABELS.COMMAND_CENTER,
    iconName: 'workstation',
    group: 'CORE',
    keywords: 'centrum dowodzenia orkiestrator konsola polecenia wykonanie',
  },
  {
    id: 'AI_AGENTS',
    label: PL_MODULE_LABELS.AI_AGENTS,
    iconName: 'network_pcs',
    group: 'CORE',
    keywords: 'agenci ai zespol agentow status zadania',
  },
  {
    id: 'APPROVAL_CENTER',
    label: PL_MODULE_LABELS.APPROVAL_CENTER,
    iconName: 'envelope_grid',
    group: 'CORE',
    keywords: 'centrum akceptacji zatwierdzen decyzje zarzad akceptuj odrzuc',
  },
  {
    id: 'PRODUCTS',
    label: PL_MODULE_LABELS.PRODUCTS,
    iconName: 'folder_open',
    group: 'OPERATIONS',
    keywords: 'produkty master sku bom receptury marza light core arctic',
  },
  {
    id: 'FINANCE',
    label: PL_MODULE_LABELS.FINANCE,
    iconName: 'calculator',
    group: 'OPERATIONS',
    keywords: 'finanse cogs marza rentownosc budzet cfo',
  },
  {
    id: 'SUPPLIERS',
    label: PL_MODULE_LABELS.SUPPLIERS,
    iconName: 'briefcase',
    group: 'OPERATIONS',
    keywords: 'dostawcy oferty zakupy proforma moq paktech agrobio pol-liofilizat',
  },
  {
    id: 'COMPLIANCE',
    label: PL_MODULE_LABELS.COMPLIANCE,
    iconName: 'doc_search',
    group: 'OPERATIONS',
    keywords: 'zgodnosc compliance certyfikaty haccp iso aqap sds sanepid',
  },
  {
    id: 'MARKET_INTELLIGENCE',
    label: PL_MODULE_LABELS.MARKET_INTELLIGENCE,
    iconName: 'globe',
    group: 'OPERATIONS',
    keywords: 'analiza rynku konkurencja trendy ceny benchmark',
  },
  {
    id: 'SALES',
    label: PL_MODULE_LABELS.SALES,
    iconName: 'inbox_globe',
    group: 'OPERATIONS',
    keywords: 'sprzedaz shopify d2c b2b zamowienia przychod',
  },
  {
    id: 'PROCUREMENT_MON',
    label: PL_MODULE_LABELS.PROCUREMENT_MON,
    iconName: 'phone',
    group: 'OPERATIONS',
    keywords: 'zamowienia mon przetargi pzp swz wojsko rblog',
  },
  {
    id: 'TASKS',
    label: PL_MODULE_LABELS.TASKS,
    iconName: 'calendar_12',
    group: 'SYSTEM',
    keywords: 'zadania lista to-do operacyjne priorytety',
  },
  {
    id: 'REPORTS',
    label: PL_MODULE_LABELS.REPORTS,
    iconName: 'doc_chart',
    group: 'SYSTEM',
    keywords: 'raporty biblioteka raportow ustalenia wnioski rekomendacje',
  },
  {
    id: 'KNOWLEDGE_CENTER',
    label: PL_MODULE_LABELS.KNOWLEDGE_CENTER,
    iconName: 'notepad_blue',
    group: 'SYSTEM',
    keywords: 'centrum wiedzy baza dokumenty pdf docx txt gemini file search ocr',
  },
  {
    id: 'EXECUTION_HISTORY',
    label: PL_MODULE_LABELS.EXECUTION_HISTORY,
    iconName: 'clock',
    group: 'SYSTEM',
    keywords: 'historia wykonan rejestr polecen logi os czasu',
  },
  {
    id: 'ROADMAP',
    label: PL_MODULE_LABELS.ROADMAP,
    iconName: 'notepad_lines',
    group: 'SYSTEM',
    keywords: 'plan wdrozenia gantt harmonogram faza p0 p1 p2 airtable make shopify drive gmail',
  },
  {
    id: 'SETTINGS',
    label: PL_MODULE_LABELS.SETTINGS,
    iconName: 'folder_tools',
    group: 'SYSTEM',
    keywords: 'ustawienia konfiguracja polaczenia api demo make airtable shopify',
  },
];

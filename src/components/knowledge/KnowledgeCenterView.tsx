import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  Database,
  FileCheck2,
  FilePlus2,
  FileSearch,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { useCommander } from '../../context/CommanderContext';
import {
  deleteKnowledgeDocument,
  getKnowledgeDocumentDetail,
  getKnowledgeStatus,
  listKnowledgeDocuments,
  reindexKnowledgeDocument,
  searchKnowledgeChunks,
  testAgentKnowledge,
  updateKnowledgeDocument,
  uploadKnowledgeDocument,
} from '../../services/knowledgeApi';
import type {
  AgentId,
  KnowledgeAgentTestResult,
  KnowledgeChunk,
  KnowledgeDocument,
  KnowledgeFileType,
  KnowledgeIndexStatus,
  KnowledgeSearchHit,
  KnowledgeSystemStatus,
} from '../../types/milvita';
import { Win95Window } from '../common/Win95Window';

const DEFAULT_CATEGORIES = [
  'Normy MON / PZP',
  'Produkty i BOM',
  'Zgodność i Jakość',
  'Dostawcy i Cenniki',
  'Finanse i Marże',
  'Sprzedaż i Rynek',
  'Procedury Operacyjne',
  'Ogólne',
];

const QUICK_TEST_QUESTIONS: Record<string, string[]> = {
  'Normy MON / PZP': [
    'Jaka jest minimalna kaloryczność racji 24H i wymagany zakres temperatur opakowania?',
    'Jakie wymagania musi spełnić podgrzewacz bezpłomieniowy FRH i jego dokumentacja SDS?',
  ],
  'Produkty i BOM': [
    'Jaka jest waga netto, kaloryczność i koszt wytworzenia (TCO) zestawu MILVITA LIGHT 12H?',
    'Jaki jest minimalny próg alarmowy marży B2B i cena detaliczna D2C?',
  ],
  'Zgodność i Jakość': [
    'Jakie są limity krytyczne dla CCP-1, CCP-2 i CCP-3 podczas pakowania barierowego?',
    'Jak długo należy archiwizować dokumentację partii i jaki format kodu partii obowiązuje?',
  ],
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const IndexStatusBadge: React.FC<{ status: KnowledgeIndexStatus }> = ({ status }) => {
  const styles: Record<KnowledgeIndexStatus, { cls: string; label: string }> = {
    GEMINI_SYNCED: {
      cls: 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]',
      label: 'GEMINI SYNCED',
    },
    INDEXED: {
      cls: 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]',
      label: 'INDEKS LOKALNY',
    },
    PROCESSING: {
      cls: 'bg-[#FDF5E6] text-[#9A6700] border-[#D99B20]',
      label: 'PRZETWARZANIE',
    },
    PENDING: {
      cls: 'bg-[#EFEFEF] text-[#525252] border-[#808080]',
      label: 'OCZEKUJE',
    },
    ERROR: {
      cls: 'bg-[#FBEAEA] text-[#C83B35] border-[#C83B35]',
      label: 'BŁĄD INDEKSU',
    },
  };
  const cfg = styles[status];
  return (
    <span
      className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border rounded-[2px] whitespace-nowrap shrink-0 ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  );
};

const FileTypeBadge: React.FC<{ fileType: KnowledgeFileType }> = ({ fileType }) => {
  const cls =
    fileType === 'PDF'
      ? 'bg-[#FBEAEA] text-[#9E241F] border-[#C83B35]'
      : fileType === 'DOCX'
      ? 'bg-[#EBF3FA] text-[#1B365D] border-[#3478B8]'
      : 'bg-[#EFEFEF] text-[#333333] border-[#808080]';
  return (
    <span
      className={`px-1.5 py-0.5 text-[10px] font-mono font-bold border rounded-[2px] shrink-0 ${cls}`}
    >
      {fileType}
    </span>
  );
};

function highlightMatch(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (trimmed.length < 2) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  try {
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, idx) =>
      regex.test(part) ? (
        <mark key={idx} className="bg-[#D9F99D] text-[#172604] px-0.5 rounded-[1px]">
          {part}
        </mark>
      ) : (
        <React.Fragment key={idx}>{part}</React.Fragment>
      )
    );
  } catch {
    return text;
  }
}

export const KnowledgeCenterView: React.FC = () => {
  const { agents } = useCommander();

  const [status, setStatus] = useState<KnowledgeSystemStatus | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [globalNotice, setGlobalNotice] = useState<string | null>(null);

  // Selected document & chunks
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [selectedDocDetail, setSelectedDocDetail] = useState<KnowledgeDocument | null>(null);
  const [docChunks, setDocChunks] = useState<KnowledgeChunk[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Inspector tabs & source preview filters
  const [inspectorTab, setInspectorTab] = useState<'SOURCES' | 'AGENT_TEST' | 'METADATA'>(
    'SOURCES'
  );
  const [pageFilter, setPageFilter] = useState<number | 'ALL'>('ALL');
  const [chunkFilterText, setChunkFilterText] = useState('');

  // Search & Library filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [agentFilter, setAgentFilter] = useState<AgentId | 'ALL'>('ALL');
  const [fileTypeFilter, setFileTypeFilter] = useState<KnowledgeFileType | 'ALL'>('ALL');
  const [tagFilter, setTagFilter] = useState<string>('');
  const [viewMode, setViewMode] = useState<'LIBRARY' | 'SEARCH_HITS'>('LIBRARY');
  const [searchHits, setSearchHits] = useState<KnowledgeSearchHit[]>([]);
  const [searching, setSearching] = useState(false);

  // Upload form
  const [uploadPanelOpen, setUploadPanelOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [uploadTagInput, setUploadTagInput] = useState('');
  const [uploadTags, setUploadTags] = useState<string[]>([]);
  const [uploadAgents, setUploadAgents] = useState<AgentId[]>(['PRODUCT_AGENT']);
  const [uploadSyncGemini, setUploadSyncGemini] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Metadata editing state
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editTagInput, setEditTagInput] = useState('');
  const [editAgents, setEditAgents] = useState<AgentId[]>([]);
  const [savingMeta, setSavingMeta] = useState(false);

  // Delete & Reindex inline confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDocActionId, setBusyDocActionId] = useState<string | null>(null);

  // Agent Knowledge Testing state
  const [testAgentId, setTestAgentId] = useState<AgentId>('PZP_MON_AGENT');
  const [testMode, setTestMode] = useState<'GEMINI_FILE_SEARCH' | 'LOCAL_EXCERPT_ONLY'>(
    'LOCAL_EXCERPT_ONLY'
  );
  const [testQuestion, setTestQuestion] = useState('');
  const [testingAgent, setTestingAgent] = useState(false);
  const [testResult, setTestResult] = useState<KnowledgeAgentTestResult | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const loadLibraryAndStatus = useCallback(async (keepSelectionId?: string | null) => {
    setLoadingList(true);
    setGlobalError(null);
    try {
      const [st, docs] = await Promise.all([getKnowledgeStatus(), listKnowledgeDocuments()]);
      setStatus(st);
      setDocuments(docs);

      if (st.geminiConfigured) {
        setUploadSyncGemini(true);
        setTestMode((prev) => (prev === 'LOCAL_EXCERPT_ONLY' ? 'GEMINI_FILE_SEARCH' : prev));
      }

      const targetId =
        keepSelectionId !== undefined
          ? keepSelectionId
          : docs.length > 0
          ? docs[0].id
          : null;

      if (targetId && docs.some((d) => d.id === targetId)) {
        setSelectedDocId(targetId);
      } else if (docs.length > 0) {
        setSelectedDocId(docs[0].id);
      } else {
        setSelectedDocId(null);
      }
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Błąd ładowania bazy wiedzy.');
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadLibraryAndStatus();
  }, [loadLibraryAndStatus]);

  const loadDocumentDetail = useCallback(async (docId: string) => {
    setLoadingDetail(true);
    try {
      const detail = await getKnowledgeDocumentDetail(docId);
      setSelectedDocDetail(detail.document);
      setDocChunks(detail.chunks);
      setEditTitle(detail.document.title);
      setEditCategory(detail.document.category);
      setEditTags(detail.document.tags);
      setEditAgents(detail.document.assignedAgents);
      setPageFilter('ALL');
      setChunkFilterText('');
      if (detail.document.assignedAgents.length > 0) {
        setTestAgentId(detail.document.assignedAgents[0]);
      }
      setTestResult(null);
      setTestError(null);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Nie udało się pobrać szczegółów dokumentu.');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedDocId) {
      void loadDocumentDetail(selectedDocId);
    } else {
      setSelectedDocDetail(null);
      setDocChunks([]);
    }
  }, [selectedDocId, loadDocumentDetail]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    documents.forEach((d) => set.add(d.category));
    return Array.from(set);
  }, [documents]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return documents.filter((doc) => {
      if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) return false;
      if (agentFilter !== 'ALL' && !doc.assignedAgents.includes(agentFilter)) return false;
      if (fileTypeFilter !== 'ALL' && doc.fileType !== fileTypeFilter) return false;
      if (tagFilter && !doc.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())) {
        return false;
      }
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.originalFileName.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [documents, searchQuery, categoryFilter, agentFilter, fileTypeFilter, tagFilter]);

  const runFragmentSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery !== undefined ? overrideQuery : searchQuery).trim();
    setSearching(true);
    setGlobalError(null);
    try {
      const hits = await searchKnowledgeChunks({
        q,
        category: categoryFilter,
        tag: tagFilter || undefined,
        agentId: agentFilter,
      });
      setSearchHits(hits);
      setViewMode('SEARCH_HITS');
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Błąd wyszukiwania fragmentów.');
    } finally {
      setSearching(false);
    }
  };

  const handleAddUploadTag = () => {
    const clean = uploadTagInput.trim();
    if (!clean) return;
    if (!uploadTags.includes(clean)) {
      setUploadTags((prev) => [...prev, clean]);
    }
    setUploadTagInput('');
  };

  const handleAddEditTag = () => {
    const clean = editTagInput.trim();
    if (!clean) return;
    if (!editTags.includes(clean)) {
      setEditTags((prev) => [...prev, clean]);
    }
    setEditTagInput('');
  };

  const toggleAgentInList = (list: AgentId[], id: AgentId): AgentId[] =>
    list.includes(id) ? list.filter((item) => item !== id) : [...list, id];

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) {
      setGlobalError('Wybierz plik PDF, DOCX lub TXT przed przesłaniem.');
      return;
    }

    setUploading(true);
    setGlobalError(null);
    setGlobalNotice(null);

    try {
      const resp = await uploadKnowledgeDocument({
        file: uploadFile,
        title: uploadTitle.trim() || uploadFile.name.replace(/\.[^.]+$/, ''),
        category: uploadCategory,
        tags: uploadTags,
        assignedAgents: uploadAgents,
        syncGemini: uploadSyncGemini,
      });

      setGlobalNotice(
        resp.warning
          ? `Dokument "${resp.document.title}" dodany (${resp.chunksCount} fragmentów). Uwaga: ${resp.warning}`
          : `Dokument "${resp.document.title}" został wgrany, podzielony na ${resp.chunksCount} fragmentów i zindeksowany.`
      );
      setUploadFile(null);
      setUploadTitle('');
      setUploadTags([]);
      setUploadPanelOpen(false);
      await loadLibraryAndStatus(resp.document.id);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Nie udało się wgrać dokumentu.');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocDetail) return;
    setSavingMeta(true);
    setGlobalError(null);
    setGlobalNotice(null);
    try {
      const updated = await updateKnowledgeDocument(selectedDocDetail.id, {
        title: editTitle,
        category: editCategory,
        tags: editTags,
        assignedAgents: editAgents,
      });
      setSelectedDocDetail(updated);
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      setGlobalNotice(`Zapisano metadane i przypisania agentów dla "${updated.title}".`);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Błąd zapisu metadanych.');
    } finally {
      setSavingMeta(false);
    }
  };

  const handleReindexDoc = async (doc: KnowledgeDocument, syncGemini: boolean) => {
    setBusyDocActionId(doc.id);
    setGlobalError(null);
    setGlobalNotice(null);
    try {
      const updated = await reindexKnowledgeDocument(doc.id, syncGemini);
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (selectedDocId === doc.id) {
        await loadDocumentDetail(doc.id);
      }
      const st = await getKnowledgeStatus();
      setStatus(st);
      setGlobalNotice(
        updated.indexStatus === 'GEMINI_SYNCED'
          ? `Dokument "${updated.title}" został zsynchronizowany z Gemini File Search.`
          : `Dokument "${updated.title}" został ponownie zindeksowany lokalnie.`
      );
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Błąd reindeksacji dokumentu.');
    } finally {
      setBusyDocActionId(null);
    }
  };

  const handleDeleteDoc = async (doc: KnowledgeDocument) => {
    setBusyDocActionId(doc.id);
    setGlobalError(null);
    setGlobalNotice(null);
    try {
      await deleteKnowledgeDocument(doc.id);
      setConfirmDeleteId(null);
      setGlobalNotice(`Usunięto dokument "${doc.title}" wraz z jego indeksem.`);
      const nextSelection = documents.find((d) => d.id !== doc.id)?.id ?? null;
      await loadLibraryAndStatus(nextSelection);
    } catch (err) {
      setGlobalError(err instanceof Error ? err.message : 'Błąd usuwania dokumentu.');
    } finally {
      setBusyDocActionId(null);
    }
  };

  const handleRunAgentTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocDetail) return;
    if (!testQuestion.trim()) {
      setTestError('Wpisz pytanie testowe dla agenta.');
      return;
    }

    setTestingAgent(true);
    setTestError(null);
    try {
      const result = await testAgentKnowledge({
        documentId: selectedDocDetail.id,
        agentId: testAgentId,
        question: testQuestion.trim(),
        mode: testMode,
      });
      setTestResult(result);
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Nie udało się wykonać testu wiedzy.');
    } finally {
      setTestingAgent(false);
    }
  };

  const jumpToCitationPage = (pageNumber: number) => {
    setInspectorTab('SOURCES');
    setPageFilter(pageNumber);
  };

  const pageNumbers = useMemo(() => {
    const set = new Set<number>();
    docChunks.forEach((c) => set.add(c.pageNumber));
    return Array.from(set).sort((a, b) => a - b);
  }, [docChunks]);

  const visibleChunks = useMemo(() => {
    const q = chunkFilterText.trim().toLowerCase();
    return docChunks.filter((c) => {
      if (pageFilter !== 'ALL' && c.pageNumber !== pageFilter) return false;
      if (!q) return true;
      return (
        c.content.toLowerCase().includes(q) || c.sectionTitle.toLowerCase().includes(q)
      );
    });
  }, [docChunks, pageFilter, chunkFilterText]);

  const agentNameById = useMemo(() => {
    const map = new Map<AgentId, { code: string; name: string }>();
    agents.forEach((a) => map.set(a.id, { code: a.code, name: a.name }));
    return map;
  }, [agents]);

  return (
    <div className="space-y-3">
      {/* Header & Server Status Bar */}
      <Win95Window
        title="KNOWLEDGE CENTER · BAZA WIEDZY I GEMINI FILE SEARCH"
        subtitle="Przechowywanie, indeksacja i testowanie wiedzy agentów po stronie serwera"
        icon={<BookOpen className="w-4 h-4" />}
        headerRight={
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => void loadLibraryAndStatus(selectedDocId)}
              disabled={loadingList}
              className="win95-btn px-2 py-1 text-[11px]"
              title="Odśwież bibliotekę i status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Odśwież</span>
            </button>
            <button
              onClick={() => setUploadPanelOpen((v) => !v)}
              className="win95-btn-lime px-2.5 py-1 text-[11px]"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>{uploadPanelOpen ? 'Ukryj wgrywanie' : '+ Dodaj dokument'}</span>
            </button>
          </div>
        }
      >
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <div className="win95-sunken p-2 bg-white">
              <div className="text-[10px] font-mono text-[#525252]">BACKEND REPOZYTORIUM</div>
              <div className="text-xs font-bold text-[#16803C] flex items-center gap-1 mt-0.5">
                <Database className="w-3.5 h-3.5" />
                <span>SERWER AKTYWNY</span>
              </div>
            </div>

            <div className="win95-sunken p-2 bg-white">
              <div className="text-[10px] font-mono text-[#525252]">GEMINI FILE SEARCH</div>
              <div
                className={`text-xs font-bold flex items-center gap-1 mt-0.5 ${
                  status?.geminiConfigured ? 'text-[#16803C]' : 'text-[#9A6700]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {status?.geminiConfigured ? 'KLUCZ SERWERA OK' : 'BRAK GEMINI_API_KEY'}
                </span>
              </div>
            </div>

            <div className="win95-sunken p-2 bg-white">
              <div className="text-[10px] font-mono text-[#525252]">DOKUMENTY / INDEKS</div>
              <div className="text-sm font-mono font-bold text-[#202020] tabular-nums mt-0.5">
                {status ? `${status.indexedDocuments} / ${status.totalDocuments}` : '—'}
              </div>
            </div>

            <div className="win95-sunken p-2 bg-white">
              <div className="text-[10px] font-mono text-[#525252]">GEMINI SYNCED</div>
              <div className="text-sm font-mono font-bold text-[#1B365D] tabular-nums mt-0.5">
                {status ? status.geminiSyncedDocuments : '—'}
              </div>
            </div>

            <div className="win95-sunken p-2 bg-white col-span-2 md:col-span-1">
              <div className="text-[10px] font-mono text-[#525252]">FRAGMENTY (STRONY)</div>
              <div className="text-sm font-mono font-bold text-[#202020] tabular-nums mt-0.5">
                {status ? status.totalChunks : '—'}
              </div>
            </div>
          </div>

          <div className="win95-sunken px-2.5 py-1.5 bg-[#F6F9FC] text-[11px] text-[#303030] flex flex-wrap items-center justify-between gap-2">
            <span>
              Dokumenty PDF, DOCX i TXT są walidowane, dzielone na strony i przechowywane wyłącznie po stronie serwera. Klucze API nie są przesyłane ani zapisywane w przeglądarce.
            </span>
            {status?.fileSearchStoreName && (
              <span className="font-mono text-[10px] text-[#1B365D]">
                Store: {status.fileSearchStoreName}
              </span>
            )}
          </div>

          {globalError && (
            <div className="win95-sunken p-2 bg-[#FBEAEA] border border-[#C83B35] text-xs text-[#9E241F] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {globalError}
              </span>
              <button
                onClick={() => setGlobalError(null)}
                className="win95-btn px-2 py-0.5 text-[10px]"
              >
                Zamknij
              </button>
            </div>
          )}

          {globalNotice && (
            <div className="win95-sunken p-2 bg-[#E6F4EA] border border-[#16803C] text-xs text-[#125C2B] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {globalNotice}
              </span>
              <button
                onClick={() => setGlobalNotice(null)}
                className="win95-btn px-2 py-0.5 text-[10px]"
              >
                OK
              </button>
            </div>
          )}
        </div>
      </Win95Window>

      {/* Upload Document Window */}
      {uploadPanelOpen && (
        <Win95Window
          title="DODAJ DOKUMENT DO BAZY WIEDZY (PDF / DOCX / TXT)"
          icon={<Upload className="w-4 h-4" />}
          headerRight={
            <button
              onClick={() => setUploadPanelOpen(false)}
              className="win95-btn px-2 py-0.5 text-[10px]"
            >
              Zamknij
            </button>
          }
        >
          <form onSubmit={handleUploadSubmit} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-[#202020] mb-1">
                  1. Plik źródłowy (.pdf, .docx, .txt · maks. 15 MB)
                </label>
                <div className="win95-sunken p-2 bg-white space-y-1.5">
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      setUploadFile(f);
                      if (f && !uploadTitle.trim()) {
                        setUploadTitle(f.name.replace(/\.[^.]+$/, ''));
                      }
                    }}
                    className="w-full text-xs file:mr-2 file:py-1 file:px-2 file:border file:border-[#808080] file:bg-[#E4E4E4] file:text-xs file:font-semibold file:cursor-pointer"
                  />
                  {uploadFile && (
                    <div className="text-[11px] font-mono text-[#1B365D]">
                      Wybrano: {uploadFile.name} ({formatBytes(uploadFile.size)})
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#202020] mb-1">
                  2. Tytuł dokumentu w bibliotece
                </label>
                <input
                  type="text"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  placeholder="np. Specyfikacja SWZ 2. RBLog 2026"
                  className="win95-sunken w-full px-2.5 py-1.5 text-xs bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#202020] mb-1">
                  3. Kategoria operacyjna
                </label>
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="win95-sunken w-full px-2 py-1.5 text-xs bg-white"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Tags */}
              <div>
                <label className="block text-[11px] font-bold text-[#202020] mb-1">
                  4. Tagi tematyczne
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={uploadTagInput}
                    onChange={(e) => setUploadTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddUploadTag();
                      }
                    }}
                    placeholder="Wpisz tag (np. AQAP 2110, FRH) i naciśnij Dodaj"
                    className="win95-sunken flex-1 px-2.5 py-1 text-xs bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddUploadTag}
                    className="win95-btn px-2.5 py-1 text-xs"
                  >
                    Dodaj tag
                  </button>
                </div>
                {uploadTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {uploadTags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#EBF3FA] border border-[#3478B8] text-[10px] font-mono text-[#1B365D] rounded-[2px]"
                      >
                        #{t}
                        <button
                          type="button"
                          onClick={() =>
                            setUploadTags((prev) => prev.filter((item) => item !== t))
                          }
                          className="font-bold hover:text-[#C83B35]"
                          aria-label={`Usuń tag ${t}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Agents assignment */}
              <div>
                <label className="block text-[11px] font-bold text-[#202020] mb-1">
                  5. Przypisz dokument do wybranych agentów AI
                </label>
                <div className="win95-sunken p-2 bg-white grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {agents.map((ag) => {
                    const checked = uploadAgents.includes(ag.id);
                    return (
                      <label
                        key={ag.id}
                        className={`flex items-center gap-1.5 px-1.5 py-1 text-[11px] rounded-[2px] border cursor-pointer ${
                          checked
                            ? 'bg-[#E6F4EA] border-[#16803C] font-semibold'
                            : 'bg-[#F8F8F8] border-[#D0D0D0]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setUploadAgents((prev) => toggleAgentInList(prev, ag.id))
                          }
                        />
                        <span className="truncate font-mono text-[10px]">{ag.code}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#C8C8C8]">
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={uploadSyncGemini}
                  onChange={(e) => setUploadSyncGemini(e.target.checked)}
                />
                <span>
                  Wyślij i zindeksuj w <strong>Gemini API File Search Store</strong>
                  {!status?.geminiConfigured && (
                    <span className="text-[#9A6700] ml-1">
                      (brak GEMINI_API_KEY — zapisze w indeksie lokalnym)
                    </span>
                  )}
                </span>
              </label>

              <button
                type="submit"
                disabled={uploading || !uploadFile}
                className="win95-btn-primary px-3.5 py-1.5 text-xs"
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{uploading ? 'Przetwarzanie i indeksacja...' : 'Prześlij i zindeksuj dokument'}</span>
              </button>
            </div>
          </form>
        </Win95Window>
      )}

      {/* Search & Filter Toolbar */}
      <Win95Window
        title="WYSZUKIWANIE I FILTROWANIE BAZY WIEDZY"
        icon={<Search className="w-4 h-4" />}
        muted
        headerRight={
          <div className="flex items-center gap-1">
            <button
              onClick={() => setViewMode('LIBRARY')}
              className={`px-2 py-0.5 text-[10px] font-mono rounded-[2px] border ${
                viewMode === 'LIBRARY'
                  ? 'bg-[#84CC16] text-[#172604] border-[#3F6212] font-bold'
                  : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
              }`}
            >
              Biblioteka ({filteredDocuments.length})
            </button>
            <button
              onClick={() => void runFragmentSearch()}
              className={`px-2 py-0.5 text-[10px] font-mono rounded-[2px] border ${
                viewMode === 'SEARCH_HITS'
                  ? 'bg-[#84CC16] text-[#172604] border-[#3F6212] font-bold'
                  : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
              }`}
            >
              Trafienia w treści ({searchHits.length})
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-center">
          <div className="lg:col-span-5 flex gap-1.5">
            <div className="win95-sunken flex-1 flex items-center px-2 py-1 gap-1.5 bg-white">
              <Search className="w-3.5 h-3.5 text-[#525252] shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void runFragmentSearch();
                  }
                }}
                placeholder="Szukaj po tytule, tagach lub treści (np. NO-89-A200, zgrzew, FRH)..."
                className="w-full text-xs bg-transparent focus:outline-none"
              />
            </div>
            <button
              onClick={() => void runFragmentSearch()}
              disabled={searching}
              className="win95-btn-primary px-3 py-1 text-xs shrink-0"
            >
              {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Szukaj'}
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="win95-sunken px-2 py-1 text-xs bg-white"
              aria-label="Filtruj po kategorii"
            >
              <option value="ALL">Wszystkie kategorie</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value as AgentId | 'ALL')}
              className="win95-sunken px-2 py-1 text-xs bg-white"
              aria-label="Filtruj po agencie"
            >
              <option value="ALL">Wszyscy agenci AI</option>
              {agents.map((ag) => (
                <option key={ag.id} value={ag.id}>
                  {ag.code} · {ag.name}
                </option>
              ))}
            </select>

            <div className="flex gap-1.5">
              <select
                value={fileTypeFilter}
                onChange={(e) =>
                  setFileTypeFilter(e.target.value as KnowledgeFileType | 'ALL')
                }
                className="win95-sunken flex-1 px-2 py-1 text-xs bg-white"
                aria-label="Filtruj po formacie pliku"
              >
                <option value="ALL">Formaty: PDF/DOCX/TXT</option>
                <option value="PDF">Tylko PDF</option>
                <option value="DOCX">Tylko DOCX</option>
                <option value="TXT">Tylko TXT</option>
              </select>

              {(searchQuery ||
                categoryFilter !== 'ALL' ||
                agentFilter !== 'ALL' ||
                fileTypeFilter !== 'ALL' ||
                tagFilter) && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setCategoryFilter('ALL');
                    setAgentFilter('ALL');
                    setFileTypeFilter('ALL');
                    setTagFilter('');
                    setViewMode('LIBRARY');
                  }}
                  className="win95-btn px-2 py-1 text-[11px]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {tagFilter && (
          <div className="mt-2 flex items-center gap-2 text-xs">
            <span className="text-[#525252]">Aktywny filtr tagu:</span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#EBF3FA] border border-[#3478B8] text-[11px] font-mono text-[#1B365D] rounded-[2px]">
              #{tagFilter}
              <button
                onClick={() => setTagFilter('')}
                className="font-bold hover:text-[#C83B35]"
              >
                ×
              </button>
            </span>
          </div>
        )}
      </Win95Window>

      {/* Search Hits Banner View */}
      {viewMode === 'SEARCH_HITS' && (
        <Win95Window
          title={`WYNIKI WYSZUKIWANIA W TREŚCI DOKUMENTÓW (${searchHits.length})`}
          icon={<FileSearch className="w-4 h-4" />}
          headerRight={
            <button
              onClick={() => setViewMode('LIBRARY')}
              className="win95-btn px-2 py-0.5 text-[10px]"
            >
              Powrót do listy dokumentów
            </button>
          }
        >
          {searchHits.length === 0 ? (
            <div className="win95-sunken p-4 bg-white text-xs text-[#525252] text-center">
              Brak pasujących fragmentów dla podanego zapytania i aktywnych filtrów.
            </div>
          ) : (
            <div className="win95-sunken bg-white divide-y divide-[#DCDCDC] max-h-72 overflow-y-auto">
              {searchHits.map((hit) => (
                <div
                  key={hit.chunkId}
                  className="p-2.5 hover:bg-[#F5F9FD] flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <FileTypeBadge fileType={hit.fileType} />
                      <span className="text-xs font-bold text-[#1B365D]">
                        {hit.documentTitle}
                      </span>
                      <span className="px-1.5 py-0.5 bg-[#FFF7DF] border border-[#D99B20] text-[#7A5200] font-mono text-[10px] font-bold rounded-[2px]">
                        Strona {hit.pageNumber}
                      </span>
                      <span className="text-[11px] font-mono text-[#525252]">
                        Sekcja: {hit.sectionTitle}
                      </span>
                    </div>
                    <p className="text-xs text-[#202020] leading-relaxed">
                      {highlightMatch(hit.excerpt, searchQuery)}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setSelectedDocId(hit.documentId);
                      setInspectorTab('SOURCES');
                      setPageFilter(hit.pageNumber);
                    }}
                    className="win95-btn px-2.5 py-1 text-[11px] shrink-0"
                  >
                    Otwórz str. {hit.pageNumber}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Win95Window>
      )}

      {/* Main Split Workspace: Document Library + Document Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        {/* Left: Library */}
        <Win95Window
          title={`BIBLIOTEKA DOKUMENTÓW (${filteredDocuments.length})`}
          icon={<FolderOpen className="w-4 h-4" />}
          className="xl:col-span-5"
          bodyClassName="p-2"
        >
          {loadingList ? (
            <div className="p-6 text-center text-xs text-[#525252] flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Ładowanie biblioteki z serwera...</span>
            </div>
          ) : filteredDocuments.length === 0 ? (
            <div className="win95-sunken p-6 bg-white text-center text-xs text-[#525252]">
              Brak dokumentów spełniających wybrane kryteria. Użyj przycisku „+ Dodaj dokument”, aby wgrać plik PDF, DOCX lub TXT.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[640px] overflow-y-auto pr-0.5">
              {filteredDocuments.map((doc) => {
                const isSelected = doc.id === selectedDocId;
                const isBusy = busyDocActionId === doc.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`p-2.5 rounded-[2px] border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#EBF3FA] border-[#1B365D] shadow-xs'
                        : 'bg-white border-[#C8C8C8] hover:bg-[#F7F9FB]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <FileTypeBadge fileType={doc.fileType} />
                          <span className="text-xs font-bold text-[#202020] break-words">
                            {doc.title}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-[#525252] truncate mt-0.5">
                          {doc.originalFileName} · {formatBytes(doc.sizeBytes)} · {doc.pageCount}{' '}
                          str. · {doc.chunkCount} fragm.
                        </div>
                      </div>
                      <IndexStatusBadge status={doc.indexStatus} />
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className="px-1.5 py-0.5 bg-[#EFEFEF] border border-[#B0B0B0] text-[10px] font-semibold text-[#202020] rounded-[2px]">
                        {doc.category}
                      </span>
                      {doc.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setTagFilter(t);
                          }}
                          className="px-1.5 py-0.5 bg-[#F8FAFC] border border-[#CBD5E1] text-[10px] font-mono text-[#334155] rounded-[2px] hover:bg-[#E2E8F0]"
                          title={`Filtruj po tagu #${t}`}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>

                    <div className="mt-2 pt-1.5 border-t border-[#E0E0E0] flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        {doc.assignedAgents.length === 0 ? (
                          <span className="text-[10px] font-mono text-[#9A6700]">
                            Brak przypisanych agentów
                          </span>
                        ) : (
                          doc.assignedAgents.map((aid) => (
                            <span
                              key={aid}
                              className="px-1 py-0.5 bg-[#1B365D] text-[#84CC16] font-mono text-[9px] font-bold rounded-[2px]"
                            >
                              {agentNameById.get(aid)?.code || aid}
                            </span>
                          ))
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleReindexDoc(doc, Boolean(status?.geminiConfigured))
                          }
                          className="win95-btn px-1.5 py-0.5 text-[10px]"
                          title="Ponownie przetwórz i zindeksuj dokument"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          <span>Indeksuj</span>
                        </button>

                        {confirmDeleteId === doc.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDeleteDoc(doc)}
                              className="px-1.5 py-0.5 text-[10px] font-bold bg-[#C83B35] text-white border border-[#7A1D19] rounded-[2px]"
                            >
                              Potwierdź
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="win95-btn px-1.5 py-0.5 text-[10px]"
                            >
                              Anuluj
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(doc.id)}
                            className="win95-btn px-1.5 py-0.5 text-[10px] text-[#9E241F]"
                            title="Usuń dokument z serwera"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Win95Window>

        {/* Right: Document Inspector */}
        <Win95Window
          title={
            selectedDocDetail
              ? `INSPEKTOR: ${selectedDocDetail.title}`
              : 'INSPEKTOR DOKUMENTU'
          }
          subtitle={
            selectedDocDetail
              ? `${selectedDocDetail.originalFileName} · ${selectedDocDetail.pageCount} stron`
              : undefined
          }
          icon={<FileText className="w-4 h-4" />}
          className="xl:col-span-7"
          headerRight={
            selectedDocDetail ? <IndexStatusBadge status={selectedDocDetail.indexStatus} /> : null
          }
        >
          {!selectedDocDetail ? (
            <div className="win95-sunken p-8 bg-white text-center text-xs text-[#525252]">
              Wybierz dokument z biblioteki po lewej stronie, aby podejrzeć strony źródłowe, edytować przypisania agentów lub przetestować wiedzę agenta.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Metadata summary strip */}
              <div className="win95-sunken p-2.5 bg-[#FAFAFA] grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <div>
                  <div className="text-[10px] font-mono text-[#525252]">FORMAT / ROZMIAR</div>
                  <div className="font-mono font-bold text-[#202020]">
                    {selectedDocDetail.fileType} · {formatBytes(selectedDocDetail.sizeBytes)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-[#525252]">STRONY / FRAGMENTY</div>
                  <div className="font-mono font-bold text-[#202020]">
                    {selectedDocDetail.pageCount} str. / {selectedDocDetail.chunkCount} fragm.
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-[#525252]">ZINDEKSOWANO</div>
                  <div className="font-mono text-[#202020]">
                    {formatDateTime(selectedDocDetail.indexedAt)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] font-mono text-[#525252]">POCHODZENIE</div>
                  <div className="font-mono text-[#202020]">
                    {selectedDocDetail.isReferenceSeed ? 'Dokument referencyjny' : 'Wgrany plik'}
                  </div>
                </div>
              </div>

              {selectedDocDetail.errorMessage && (
                <div className="win95-sunken p-2 bg-[#FBEAEA] border border-[#C83B35] text-xs text-[#9E241F]">
                  Błąd indeksowania: {selectedDocDetail.errorMessage}
                </div>
              )}

              {/* Tabs */}
              <div className="flex flex-wrap gap-1 border-b-2 border-[#808080] pb-1.5">
                <button
                  onClick={() => setInspectorTab('SOURCES')}
                  className={
                    inspectorTab === 'SOURCES'
                      ? 'win95-btn-primary px-3 py-1 text-xs'
                      : 'win95-btn px-3 py-1 text-xs'
                  }
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  <span>Podgląd źródeł i stron</span>
                </button>
                <button
                  onClick={() => setInspectorTab('AGENT_TEST')}
                  className={
                    inspectorTab === 'AGENT_TEST'
                      ? 'win95-btn-primary px-3 py-1 text-xs'
                      : 'win95-btn px-3 py-1 text-xs'
                  }
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Test wiedzy agenta</span>
                </button>
                <button
                  onClick={() => setInspectorTab('METADATA')}
                  className={
                    inspectorTab === 'METADATA'
                      ? 'win95-btn-primary px-3 py-1 text-xs'
                      : 'win95-btn px-3 py-1 text-xs'
                  }
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Kategoria, tagi i agenci</span>
                </button>
              </div>

              {/* TAB 1: Sources & Pages */}
              {inspectorTab === 'SOURCES' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        onClick={() => setPageFilter('ALL')}
                        className={`px-2 py-1 text-[11px] font-mono rounded-[2px] border ${
                          pageFilter === 'ALL'
                            ? 'bg-[#1B365D] text-white border-[#0C1B33] font-bold'
                            : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
                        }`}
                      >
                        Wszystkie ({docChunks.length})
                      </button>
                      {pageNumbers.map((pNum) => (
                        <button
                          key={pNum}
                          onClick={() => setPageFilter(pNum)}
                          className={`px-2 py-1 text-[11px] font-mono rounded-[2px] border ${
                            pageFilter === pNum
                              ? 'bg-[#84CC16] text-[#172604] border-[#3F6212] font-bold'
                              : 'bg-[#E4E4E4] text-[#202020] border-[#808080]'
                          }`}
                        >
                          Str. {pNum}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={chunkFilterText}
                      onChange={(e) => setChunkFilterText(e.target.value)}
                      placeholder="Filtruj treść na stronach..."
                      className="win95-sunken px-2.5 py-1 text-xs bg-white w-full sm:w-56"
                    />
                  </div>

                  {loadingDetail ? (
                    <div className="p-6 text-center text-xs text-[#525252] flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Wczytywanie stron dokumentu...</span>
                    </div>
                  ) : (
                    <div className="win95-sunken bg-white divide-y divide-[#DCDCDC] max-h-[460px] overflow-y-auto">
                      {visibleChunks.length === 0 ? (
                        <div className="p-4 text-xs text-[#525252] text-center">
                          Brak fragmentów pasujących do filtra na wybranej stronie.
                        </div>
                      ) : (
                        visibleChunks.map((chunk) => (
                          <div key={chunk.id} className="p-3 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F3F6FA] px-2 py-1 border border-[#D4DFEC] rounded-[2px]">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="px-1.5 py-0.5 bg-[#1B365D] text-[#84CC16] font-mono text-[10px] font-bold rounded-[2px]">
                                  STRONA {chunk.pageNumber}
                                </span>
                                <span className="text-xs font-bold text-[#1B365D]">
                                  {chunk.sectionTitle}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-[#525252]">
                                {chunk.id} · {chunk.wordCount} słów
                              </span>
                            </div>
                            <pre className="whitespace-pre-wrap font-sans text-xs text-[#202020] leading-relaxed">
                              {highlightMatch(
                                chunk.content,
                                chunkFilterText || searchQuery
                              )}
                            </pre>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: Agent Knowledge Test */}
              {inspectorTab === 'AGENT_TEST' && (
                <div className="space-y-3">
                  <form onSubmit={handleRunAgentTest} className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-[#202020] mb-1">
                          Wybierz testowanego agenta AI
                        </label>
                        <select
                          value={testAgentId}
                          onChange={(e) => setTestAgentId(e.target.value as AgentId)}
                          className="win95-sunken w-full px-2 py-1.5 text-xs bg-white"
                        >
                          {agents.map((ag) => {
                            const assigned = selectedDocDetail.assignedAgents.includes(ag.id);
                            return (
                              <option key={ag.id} value={ag.id}>
                                {ag.code} · {ag.name} {assigned ? '★ (przypisany)' : ''}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-[#202020] mb-1">
                          Tryb odpowiedzi i wyszukiwania
                        </label>
                        <select
                          value={testMode}
                          onChange={(e) =>
                            setTestMode(
                              e.target.value as 'GEMINI_FILE_SEARCH' | 'LOCAL_EXCERPT_ONLY'
                            )
                          }
                          className="win95-sunken w-full px-2 py-1.5 text-xs bg-white"
                        >
                          <option value="GEMINI_FILE_SEARCH">
                            Gemini File Search API (AI + cytowania)
                          </option>
                          <option value="LOCAL_EXCERPT_ONLY">
                            Indeks lokalny (deterministyczne fragmenty)
                          </option>
                        </select>
                      </div>
                    </div>

                    {testMode === 'GEMINI_FILE_SEARCH' && !status?.geminiConfigured && (
                      <div className="win95-sunken p-2 bg-[#FDF5E6] border border-[#D99B20] text-[11px] text-[#7A5200]">
                        Klucz <code>GEMINI_API_KEY</code> nie jest jeszcze ustawiony w sekretach serwera. Wywołanie Gemini File Search zwróci komunikat o braku klucza — do testu bez klucza API możesz użyć trybu „Indeks lokalny (deterministyczne fragmenty)”.
                      </div>
                    )}

                    {/* Quick sample prompts */}
                    <div>
                      <div className="text-[10px] font-mono text-[#525252] mb-1">
                        PRZYKŁADOWE PYTANIA KONTROLNE:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(
                          QUICK_TEST_QUESTIONS[selectedDocDetail.category] || [
                            'Jakie są najważniejsze wymagania techniczne i liczbowe zawarte w tym dokumencie?',
                            'Wskaż procedury kontrolne oraz progi alarmowe opisane w tym dokumencie.',
                          ]
                        ).map((sample, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => setTestQuestion(sample)}
                            className="win95-btn px-2 py-1 text-[11px] text-left"
                          >
                            {sample}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#202020] mb-1">
                        Pytanie testowe do agenta na podstawie wybranego dokumentu
                      </label>
                      <textarea
                        rows={2}
                        value={testQuestion}
                        onChange={(e) => setTestQuestion(e.target.value)}
                        placeholder={`Zadaj pytanie agentowi ${
                          agentNameById.get(testAgentId)?.name || testAgentId
                        } na bazie "${selectedDocDetail.title}"...`}
                        className="win95-sunken w-full p-2 text-xs bg-white"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#525252] font-mono">
                        Źródło: {selectedDocDetail.originalFileName}
                      </span>
                      <button
                        type="submit"
                        disabled={testingAgent}
                        className="win95-btn-lime px-3.5 py-1.5 text-xs"
                      >
                        {testingAgent ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Bot className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {testingAgent ? 'Analiza dokumentu...' : 'Uruchom test wiedzy agenta'}
                        </span>
                      </button>
                    </div>
                  </form>

                  {testError && (
                    <div className="win95-sunken p-2.5 bg-[#FBEAEA] border border-[#C83B35] text-xs text-[#9E241F]">
                      {testError}
                    </div>
                  )}

                  {testResult && (
                    <div className="win95-raised p-3 space-y-3 bg-[#F4F6F8]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C0C0C0] pb-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-1.5 py-0.5 bg-[#1B365D] text-[#84CC16] font-mono text-[10px] font-bold rounded-[2px]">
                            {testResult.agentName}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 font-mono text-[10px] font-bold border rounded-[2px] ${
                              testResult.groundedByGemini
                                ? 'bg-[#E6F4EA] text-[#16803C] border-[#16803C]'
                                : 'bg-[#EBF3FA] text-[#235789] border-[#3478B8]'
                            }`}
                          >
                            {testResult.groundedByGemini
                              ? `GEMINI FILE SEARCH (${testResult.modelUsed || 'gemini'})`
                              : 'INDEKS LOKALNY (FRAGMENTY)'}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono text-[#525252] tabular-nums">
                          Czas: {testResult.executionTimeMs} ms · {formatDateTime(testResult.timestamp)}
                        </span>
                      </div>

                      <div className="win95-sunken p-3 bg-white">
                        <div className="text-[10px] font-mono text-[#525252] mb-1">
                          ODPOWIEDŹ AGENTA:
                        </div>
                        <div className="text-xs text-[#202020] whitespace-pre-wrap leading-relaxed">
                          {testResult.answer}
                        </div>
                      </div>

                      {/* Mandatory Source & Exact Fragment Location Citations */}
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-[#1B365D]">
                          ŹRÓDŁO DOKUMENTU I LOKALIZACJA WYKORZYSTANEGO FRAGMENTU ({testResult.citations.length})
                        </div>

                        {testResult.citations.length === 0 ? (
                          <div className="win95-sunken p-2.5 bg-white text-xs text-[#525252]">
                            Nie zidentyfikowano bezpośrednio dopasowanego fragmentu w tym zapytaniu.
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {testResult.citations.map((cit, idx) => (
                              <div
                                key={`${cit.documentId}-${cit.pageNumber}-${idx}`}
                                className="win95-sunken p-2.5 bg-white space-y-1"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                    <span className="font-bold text-[#202020]">
                                      {cit.documentTitle}
                                    </span>
                                    <span className="font-mono text-[10px] text-[#525252]">
                                      ({cit.originalFileName})
                                    </span>
                                    <span className="px-1.5 py-0.5 bg-[#FFF7DF] border border-[#D99B20] text-[#7A5200] font-mono text-[10px] font-bold rounded-[2px]">
                                      Strona {cit.pageNumber}
                                    </span>
                                    <span className="text-[11px] font-mono text-[#1B365D]">
                                      Sekcja: {cit.sectionTitle}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => jumpToCitationPage(cit.pageNumber)}
                                    className="win95-btn px-2 py-0.5 text-[10px]"
                                  >
                                    Pokaż str. {cit.pageNumber}
                                  </button>
                                </div>
                                <p className="text-xs text-[#303030] border-l-2 border-[#84CC16] pl-2 py-0.5 bg-[#FAFAFA]">
                                  {cit.excerpt}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: Metadata & Agent Assignment */}
              {inspectorTab === 'METADATA' && (
                <form onSubmit={handleSaveMetadata} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#202020] mb-1">
                        Tytuł dokumentu
                      </label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="win95-sunken w-full px-2.5 py-1.5 text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-[#202020] mb-1">
                        Kategoria
                      </label>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value)}
                        className="win95-sunken w-full px-2 py-1.5 text-xs bg-white"
                      >
                        {availableCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#202020] mb-1">
                      Tagi dokumentu
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={editTagInput}
                        onChange={(e) => setEditTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddEditTag();
                          }
                        }}
                        placeholder="Dodaj nowy tag..."
                        className="win95-sunken flex-1 px-2.5 py-1 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={handleAddEditTag}
                        className="win95-btn px-2.5 py-1 text-xs"
                      >
                        Dodaj
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {editTags.map((t) => (
                        <span
                          key={t}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#EBF3FA] border border-[#3478B8] text-[11px] font-mono text-[#1B365D] rounded-[2px]"
                        >
                          #{t}
                          <button
                            type="button"
                            onClick={() =>
                              setEditTags((prev) => prev.filter((item) => item !== t))
                            }
                            className="font-bold hover:text-[#C83B35]"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#202020] mb-1">
                      Agenci AI uprawnieni do korzystania z dokumentu
                    </label>
                    <div className="win95-sunken p-2.5 bg-white grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {agents.map((ag) => {
                        const checked = editAgents.includes(ag.id);
                        return (
                          <label
                            key={ag.id}
                            className={`flex items-start gap-2 p-1.5 rounded-[2px] border cursor-pointer text-xs ${
                              checked
                                ? 'bg-[#E6F4EA] border-[#16803C]'
                                : 'bg-[#F9F9F9] border-[#D0D0D0]'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setEditAgents((prev) => toggleAgentInList(prev, ag.id))
                              }
                              className="mt-0.5"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-[11px] text-[#202020]">
                                {ag.code} · {ag.name}
                              </div>
                              <div className="text-[10px] text-[#525252] truncate">
                                {ag.specialization}
                              </div>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={savingMeta}
                      className="win95-btn-primary px-3.5 py-1.5 text-xs"
                    >
                      {savingMeta ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>{savingMeta ? 'Zapisywanie...' : 'Zapisz zmiany metadanych'}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </Win95Window>
      </div>
    </div>
  );
};

export type AgentId =
  | 'PRODUCT_AGENT'
  | 'CFO_AGENT'
  | 'SUPPLIER_AGENT'
  | 'COMPLIANCE_AGENT'
  | 'MARKET_AGENT'
  | 'SALES_AGENT'
  | 'PZP_MON_AGENT'
  | 'AUDITOR_AGENT';

export type KnowledgeFileType = 'PDF' | 'DOCX' | 'TXT';

export type KnowledgeIndexStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'INDEXED'
  | 'GEMINI_SYNCED'
  | 'ERROR';

export interface KnowledgeChunkRecord {
  id: string;
  documentId: string;
  pageNumber: number;
  sectionTitle: string;
  content: string;
  charStart: number;
  charEnd: number;
  wordCount: number;
}

export interface ServerKnowledgeDocument {
  id: string;
  title: string;
  originalFileName: string;
  storedFileName: string;
  fileType: KnowledgeFileType;
  mimeType: string;
  sizeBytes: number;
  category: string;
  tags: string[];
  assignedAgents: AgentId[];
  indexStatus: KnowledgeIndexStatus;
  geminiFileSearchStoreName: string | null;
  geminiDocumentDisplayName: string | null;
  pageCount: number;
  chunkCount: number;
  uploadedAt: string;
  indexedAt: string | null;
  errorMessage: string | null;
  isReferenceSeed: boolean;
}

export interface PublicKnowledgeDocument {
  id: string;
  title: string;
  originalFileName: string;
  fileType: KnowledgeFileType;
  mimeType: string;
  sizeBytes: number;
  category: string;
  tags: string[];
  assignedAgents: AgentId[];
  indexStatus: KnowledgeIndexStatus;
  geminiFileSearchStoreName: string | null;
  geminiDocumentDisplayName: string | null;
  pageCount: number;
  chunkCount: number;
  uploadedAt: string;
  indexedAt: string | null;
  errorMessage: string | null;
  isReferenceSeed: boolean;
}

export interface ServerKnowledgeStoreData {
  fileSearchStoreName: string | null;
  documents: ServerKnowledgeDocument[];
  chunks: KnowledgeChunkRecord[];
  updatedAt: string;
}

export interface ParsedDocumentPage {
  pageNumber: number;
  sectionTitle: string;
  text: string;
}

export interface ProcessedDocumentResult {
  fileType: KnowledgeFileType;
  pageCount: number;
  pages: ParsedDocumentPage[];
  chunks: KnowledgeChunkRecord[];
  geminiPayloadText: string;
}

export interface KnowledgeSearchQuery {
  query: string;
  category?: string;
  tag?: string;
  agentId?: AgentId;
  documentId?: string;
  limit?: number;
}

export interface KnowledgeSearchHit {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  originalFileName: string;
  fileType: KnowledgeFileType;
  category: string;
  assignedAgents: AgentId[];
  pageNumber: number;
  sectionTitle: string;
  excerpt: string;
  score: number;
  indexStatus: KnowledgeIndexStatus;
}

export interface KnowledgeCitation {
  documentId: string;
  documentTitle: string;
  originalFileName: string;
  pageNumber: number;
  sectionTitle: string;
  excerpt: string;
}

export interface KnowledgeAgentTestRequest {
  documentId: string;
  agentId: AgentId;
  question: string;
  mode: 'GEMINI_FILE_SEARCH' | 'LOCAL_EXCERPT_ONLY';
}

export interface KnowledgeAgentTestResult {
  agentId: AgentId;
  agentName: string;
  documentId: string;
  documentTitle: string;
  question: string;
  answer: string;
  mode: 'GEMINI_FILE_SEARCH' | 'LOCAL_EXCERPT_ONLY';
  modelUsed?: string;
  citations: KnowledgeCitation[];
  groundedByGemini: boolean;
  executionTimeMs: number;
  timestamp: string;
}

export interface KnowledgeSystemStatus {
  geminiConfigured: boolean;
  fileSearchStoreName: string | null;
  totalDocuments: number;
  indexedDocuments: number;
  geminiSyncedDocuments: number;
  totalChunks: number;
}

export interface AgentProfileMeta {
  id: AgentId;
  code: string;
  name: string;
  specialization: string;
}

export const AGENT_PROFILES: Record<AgentId, AgentProfileMeta> = {
  PRODUCT_AGENT: {
    id: 'PRODUCT_AGENT',
    code: 'AGT-PRD-01',
    name: 'PRODUCT AGENT',
    specialization: 'Produkty, BOM, wartości odżywcze i konfiguracje racji',
  },
  CFO_AGENT: {
    id: 'CFO_AGENT',
    code: 'AGT-CFO-02',
    name: 'CFO AGENT',
    specialization: 'Koszty jednostkowe, marże, rentowność i scenariusze cenowe',
  },
  SUPPLIER_AGENT: {
    id: 'SUPPLIER_AGENT',
    code: 'AGT-SUP-03',
    name: 'SUPPLIER AGENT',
    specialization: 'Dostawcy, oferty cenowe, MOQ, terminy dostaw i porównania',
  },
  COMPLIANCE_AGENT: {
    id: 'COMPLIANCE_AGENT',
    code: 'AGT-CMP-04',
    name: 'COMPLIANCE AGENT',
    specialization: 'HACCP, ISO 22000, AQAP 2110, dokumentacja i certyfikaty',
  },
  MARKET_AGENT: {
    id: 'MARKET_AGENT',
    code: 'AGT-MKT-05',
    name: 'MARKET AGENT',
    specialization: 'Analiza rynku, konkurencji, benchmarki cenowe i trendy',
  },
  SALES_AGENT: {
    id: 'SALES_AGENT',
    code: 'AGT-SLS-06',
    name: 'SALES AGENT',
    specialization: 'Shopify, zamówienia D2C/B2B, konwersja i rotacja SKU',
  },
  PZP_MON_AGENT: {
    id: 'PZP_MON_AGENT',
    code: 'AGT-PZP-07',
    name: 'PZP / MON AGENT',
    specialization: 'Postępowania PZP, SWZ, normy MON i dokumentacja przetargowa',
  },
  AUDITOR_AGENT: {
    id: 'AUDITOR_AGENT',
    code: 'AGT-AUD-08',
    name: 'AUDITOR AGENT',
    specialization: 'Weryfikacja wyników, kontrola dowodów i wykrywanie sprzeczności',
  },
};

export const VALID_AGENT_IDS: AgentId[] = Object.keys(AGENT_PROFILES) as AgentId[];

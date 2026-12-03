import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  DocumentValidationError,
  processKnowledgeDocument,
  sanitizeDisplayFileName,
} from './documentProcessor.ts';
import type {
  AgentId,
  KnowledgeChunkRecord,
  KnowledgeFileType,
  KnowledgeIndexStatus,
  PublicKnowledgeDocument,
  ServerKnowledgeDocument,
  ServerKnowledgeStoreData,
} from './types.ts';
import { VALID_AGENT_IDS } from './types.ts';

const DATA_ROOT_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_ROOT_DIR, 'knowledge_uploads');
const STORE_FILE_PATH = path.resolve(DATA_ROOT_DIR, 'knowledge_store.json');

interface SeedDocumentSpec {
  id: string;
  title: string;
  originalFileName: string;
  category: string;
  tags: string[];
  assignedAgents: AgentId[];
  content: string;
}

const REFERENCE_SEEDS: SeedDocumentSpec[] = [
  {
    id: 'doc_seed_norma_mon',
    title: 'Wyciąg z Normy Obronnej NO-89-A200 — Racje Żywnościowe MON',
    originalFileName: 'NO-89-A200_Wyciag_Normy_MON.txt',
    category: 'Normy MON / PZP',
    tags: ['NO-89-A200', 'MON', '2. RBLog', 'Kaloryczność', 'Opakowania'],
    assignedAgents: ['PZP_MON_AGENT', 'COMPLIANCE_AGENT', 'AUDITOR_AGENT', 'PRODUCT_AGENT'],
    content: [
      '1. ZAKRES I WYMAGANIA ENERGETYCZNE RACJI\n\nNorma obronna NO-89-A200 określa wymagania techniczne i żywieniowe dla indywidualnych racji żywnościowych przeznaczonych dla Sił Zbrojnych RP.\n\nMinimalna wartość energetyczna racji całodobowej (wariant 24H, typ CORE) wynosi 3 600 kcal przy zachowaniu udziału białka 12-15% energii całkowitej, tłuszczów 25-32% oraz węglowodanów 53-60%. Wariant racji lekkiej 12H musi dostarczać minimum 1 800 kcal oraz zawierać co najmniej jedno danie główne przystosowane do podgrzania bezpłomieniowego.\n\nMaksymalna masa całkowita zestawu 24H wraz z opakowaniem zewnętrznym nie może przekraczać 1 750 g.',
      '2. ODPORNOŚĆ OPAKOWAŃ I WARUNKI PRZECHOWYWANIA\n\nOpakowania jednostkowe dań głównych oraz opakowanie zbiorcze muszą być wykonane z wielowarstwowego laminatu barierowego PE/ALU/PET o przepuszczalności tlenu poniżej 0.5 cm3/m2/24h.\n\nWymagana odporność mechaniczna i szczelność zgrzewów musi zostać potwierdzona badaniami w zakresie temperatur od -30°C do +50°C. Okres przydatności do spożycia racji w warunkach magazynowych (4°C - 25°C) wynosi minimum 24 miesiące od daty konfekcjonowania.\n\nKażda partia produkcyjna przekazywana do 2. RBLog wymaga deklaracji zgodności AQAP 2110 oraz raportu z badań akredytowanego laboratorium.',
      '3. PODGRZEWACZ BEZPŁOMIENIOWY (FRH) I DOKUMENTACJA\n\nChemiczny podgrzewacz bezpłomieniowy (FRH, masa mieszaniny reakcyjnej 45-55 g na bazie stopu Mg-Fe) musi podnieść temperaturę dania głównego o minimum 40°C w czasie nie dłuższym niż 12 minut po dodaniu 45 ml wody.\n\nW dokumentacji przetargowej (SWZ) wymagane jest dołączenie aktualnej karty charakterystyki substancji chemicznej (SDS zgodnej z rozporządzeniem REACH / CLP) wraz z instrukcją piktogramową bezpiecznego użytkowania i utylizacji w języku polskim.',
    ].join('\f'),
  },
  {
    id: 'doc_seed_bom_light',
    title: 'Specyfikacja Techniczna BOM — MILVITA LIGHT 12H (MV-L12-001)',
    originalFileName: 'Specyfikacja_BOM_MILVITA_LIGHT_12H.txt',
    category: 'Produkty i BOM',
    tags: ['MV-L12-001', 'BOM', 'Marża', 'FRH', 'Liofilizat'],
    assignedAgents: ['PRODUCT_AGENT', 'CFO_AGENT', 'SUPPLIER_AGENT'],
    content: [
      '1. KONFIGURACJA ZESTAWU MILVITA LIGHT 12H\n\nKod MASTER SKU: MV-L12-001.\nWaga netto zestawu: 790 g | Wartość energetyczna deklarowana: 1 840 kcal (białko 64 g, tłuszcz 58 g, węglowodany 265 g, sól 4.2 g).\n\nGłówne komponenty zestawu:\n- Danie główne liofilizowane (Gulasz wołowy z kaszą gryczaną, 165 g suchej masy / 680 kcal) — dostawca referencyjny Pol-Liofilizat Sp. z o.o.\n- Suchary specjalne SU-1 (120 g / 490 kcal).\n- Czekolada gorzka wysokoenergetyczna 70% (50 g / 285 kcal).\n- Napój izotoniczny cytrynowy (25 g / 95 kcal) + kawa rozpuszczalna + cukier.',
      '2. KALKULACJA KOSZTÓW JEDNOSTKOWYCH I PROGI MARŻOWE\n\nBazowy koszt wytworzenia (TCO komponenty + konfekcjonowanie): 41.20 PLN netto.\nW tym podgrzewacz bezpłomieniowy FRH 50g: 3.85 PLN (PakTech Militaria przy MOQ 5 000 szt.) lub 4.45 PLN (dostawca rezerwowy).\n\nCena hurtowa B2B (katalog 2026): 58.00 PLN netto.\nCena detaliczna Shopify D2C: 79.00 PLN brutto.\nMinimalny próg alarmowy marży brutto dla kanału B2B wynosi 22.0%, natomiast cel portfelowy dla D2C wynosi 38.0%. Każda zmiana ceny hurtowej lub kosztów BOM powyżej 5% wymaga zatwierdzenia w Approval Center.',
    ].join('\f'),
  },
  {
    id: 'doc_seed_haccp',
    title: 'Procedura HACCP i Pakowania Barierowego MILVITA (DOC-HACCP-09)',
    originalFileName: 'Procedura_HACCP_Pakowanie_Barierowe.txt',
    category: 'Zgodność i Jakość',
    tags: ['HACCP', 'ISO 22000', 'Krytyczne Punkty Kontroli', 'Zgrzew'],
    assignedAgents: ['COMPLIANCE_AGENT', 'PRODUCT_AGENT', 'AUDITOR_AGENT'],
    content: [
      '1. KRYTYCZNE PUNKTY KONTROLI (CCP) LINII KONFEKCJONOWANIA\n\nCCP-1: Kontrola wilgotności resztkowej liofilizatów przed zamknięciem saszetki barierowej — limit krytyczny: <= 3.5% wilgotności.\nCCP-2: Kontrola szczelności zgrzewu termicznego laminatu PET/ALU/PE — temperatura zgrzewania 185°C +/- 5°C, test próżniowy w komorze podciśnieniowej 0.4 bar przez 60 sekund dla 1% próbek z każdej partii.\nCCP-3: Detekcja ciał obcych (wykrywacz metali Fe >= 1.5 mm, Non-Fe >= 2.0 mm, SS >= 2.5 mm) na wyjściu linii pakującej.',
      '2. ZNAKOWANIE PARTII I ŚLEDZIALNOŚĆ (TRACEABILITY)\n\nKażde opakowanie zbiorcze MILVITA musi posiadać czytelny kod partii w formacie MV-RRRRMM-XXX, datę minimalnej trwałości (BBD) oraz wykaz alergenów wyróżniony pogrubieniem zgodnie z Rozporządzeniem UE 1169/2011.\n\nDokumentacja partii (protokół CCP-1/2/3 oraz świadectwa jakości surowców) musi być archiwizowana przez 36 miesięcy od zakończenia okresu przydatności do spożycia i udostępniana agentowi AUDITOR AGENT podczas walidacji raportów końcowych.',
    ].join('\f'),
  },
];

function resolveSafeUploadPath(storedFileName: string): string {
  const safeBase = path.basename(storedFileName);
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new DocumentValidationError('Niedozwolona ścieżka pliku w repozytorium.', 400);
  }
  return resolved;
}

export function toPublicDocument(doc: ServerKnowledgeDocument): PublicKnowledgeDocument {
  return {
    id: doc.id,
    title: doc.title,
    originalFileName: doc.originalFileName,
    fileType: doc.fileType,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    category: doc.category,
    tags: [...doc.tags],
    assignedAgents: [...doc.assignedAgents],
    indexStatus: doc.indexStatus,
    geminiFileSearchStoreName: doc.geminiFileSearchStoreName,
    geminiDocumentDisplayName: doc.geminiDocumentDisplayName,
    pageCount: doc.pageCount,
    chunkCount: doc.chunkCount,
    uploadedAt: doc.uploadedAt,
    indexedAt: doc.indexedAt,
    errorMessage: doc.errorMessage,
    isReferenceSeed: doc.isReferenceSeed,
  };
}

export function sanitizeTags(rawTags: unknown): string[] {
  let list: string[] = [];
  if (Array.isArray(rawTags)) {
    list = rawTags.map((v) => String(v));
  } else if (typeof rawTags === 'string') {
    const trimmed = rawTags.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          list = parsed.map((v) => String(v));
        }
      } catch {
        list = trimmed.split(',');
      }
    } else if (trimmed.length > 0) {
      list = trimmed.split(',');
    }
  }

  const dedup = new Set<string>();
  for (const item of list) {
    const clean = item.trim().slice(0, 40);
    if (clean) dedup.add(clean);
  }
  return Array.from(dedup).slice(0, 15);
}

export function sanitizeAssignedAgents(rawAgents: unknown): AgentId[] {
  let list: string[] = [];
  if (Array.isArray(rawAgents)) {
    list = rawAgents.map((v) => String(v));
  } else if (typeof rawAgents === 'string') {
    const trimmed = rawAgents.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          list = parsed.map((v) => String(v));
        }
      } catch {
        list = trimmed.split(',');
      }
    } else if (trimmed.length > 0) {
      list = trimmed.split(',');
    }
  }

  const valid = new Set<AgentId>();
  for (const candidate of list) {
    const upper = candidate.trim() as AgentId;
    if (VALID_AGENT_IDS.includes(upper)) {
      valid.add(upper);
    }
  }
  return Array.from(valid);
}

export class KnowledgeDocumentRepository {
  private initPromise: Promise<void> | null = null;
  private store: ServerKnowledgeStoreData = {
    fileSearchStoreName: null,
    documents: [],
    chunks: [],
    updatedAt: new Date().toISOString(),
  };

  async ensureInitialized(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.loadOrSeed();
    }
    return this.initPromise;
  }

  private async loadOrSeed(): Promise<void> {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });

    try {
      const raw = await fs.readFile(STORE_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ServerKnowledgeStoreData>;
      this.store = {
        fileSearchStoreName:
          typeof parsed.fileSearchStoreName === 'string' ? parsed.fileSearchStoreName : null,
        documents: Array.isArray(parsed.documents) ? parsed.documents : [],
        chunks: Array.isArray(parsed.chunks) ? parsed.chunks : [],
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
      };
      return;
    } catch {
      // Initial launch: create seed reference documents cleanly on disk
    }

    const seededDocs: ServerKnowledgeDocument[] = [];
    const seededChunks: KnowledgeChunkRecord[] = [];
    const nowIso = new Date().toISOString();

    for (const seed of REFERENCE_SEEDS) {
      const buffer = Buffer.from(seed.content, 'utf-8');
      const storedFileName = `${seed.id}.txt`;
      const targetPath = resolveSafeUploadPath(storedFileName);
      await fs.writeFile(targetPath, buffer);

      const processed = await processKnowledgeDocument({
        documentId: seed.id,
        title: seed.title,
        originalFileName: seed.originalFileName,
        category: seed.category,
        fileType: 'TXT',
        buffer,
      });

      seededDocs.push({
        id: seed.id,
        title: seed.title,
        originalFileName: seed.originalFileName,
        storedFileName,
        fileType: 'TXT',
        mimeType: 'text/plain',
        sizeBytes: buffer.length,
        category: seed.category,
        tags: seed.tags,
        assignedAgents: seed.assignedAgents,
        indexStatus: 'INDEXED',
        geminiFileSearchStoreName: null,
        geminiDocumentDisplayName: null,
        pageCount: processed.pageCount,
        chunkCount: processed.chunks.length,
        uploadedAt: nowIso,
        indexedAt: nowIso,
        errorMessage: null,
        isReferenceSeed: true,
      });

      seededChunks.push(...processed.chunks);
    }

    this.store = {
      fileSearchStoreName: null,
      documents: seededDocs,
      chunks: seededChunks,
      updatedAt: nowIso,
    };
    await this.persistStore();
  }

  private async persistStore(): Promise<void> {
    this.store.updatedAt = new Date().toISOString();
    const tmpPath = `${STORE_FILE_PATH}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(this.store, null, 2), 'utf-8');
    await fs.rename(tmpPath, STORE_FILE_PATH);
  }

  async getFileSearchStoreName(): Promise<string | null> {
    await this.ensureInitialized();
    return this.store.fileSearchStoreName;
  }

  async setFileSearchStoreName(storeName: string | null): Promise<void> {
    await this.ensureInitialized();
    this.store.fileSearchStoreName = storeName;
    await this.persistStore();
  }

  async listDocuments(): Promise<PublicKnowledgeDocument[]> {
    await this.ensureInitialized();
    return [...this.store.documents]
      .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .map(toPublicDocument);
  }

  async getDocumentById(id: string): Promise<ServerKnowledgeDocument | null> {
    await this.ensureInitialized();
    return this.store.documents.find((d) => d.id === id) ?? null;
  }

  async getAllChunks(): Promise<KnowledgeChunkRecord[]> {
    await this.ensureInitialized();
    return this.store.chunks;
  }

  async getDocumentChunks(documentId: string): Promise<KnowledgeChunkRecord[]> {
    await this.ensureInitialized();
    return this.store.chunks
      .filter((c) => c.documentId === documentId)
      .sort((a, b) => a.pageNumber - b.pageNumber || a.charStart - b.charStart);
  }

  async readDocumentBuffer(doc: ServerKnowledgeDocument): Promise<Buffer> {
    const filePath = resolveSafeUploadPath(doc.storedFileName);
    return fs.readFile(filePath);
  }

  async createDocument(params: {
    title: string;
    originalFileName: string;
    fileType: KnowledgeFileType;
    mimeType: string;
    buffer: Buffer;
    category: string;
    tags: string[];
    assignedAgents: AgentId[];
  }): Promise<{ document: ServerKnowledgeDocument; chunks: KnowledgeChunkRecord[]; geminiPayloadText: string }> {
    await this.ensureInitialized();

    const documentId = `doc_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
    const ext = params.fileType.toLowerCase();
    const storedFileName = `${documentId}.${ext}`;
    const safeDisplayName = sanitizeDisplayFileName(params.originalFileName);
    const cleanTitle = (params.title || safeDisplayName.replace(/\.[^.]+$/, '')).trim().slice(0, 180);
    const cleanCategory = (params.category || 'Ogólne').trim().slice(0, 80);

    const processed = await processKnowledgeDocument({
      documentId,
      title: cleanTitle,
      originalFileName: safeDisplayName,
      category: cleanCategory,
      fileType: params.fileType,
      buffer: params.buffer,
    });

    const targetPath = resolveSafeUploadPath(storedFileName);
    await fs.writeFile(targetPath, params.buffer);

    const nowIso = new Date().toISOString();
    const record: ServerKnowledgeDocument = {
      id: documentId,
      title: cleanTitle,
      originalFileName: safeDisplayName,
      storedFileName,
      fileType: params.fileType,
      mimeType: params.mimeType,
      sizeBytes: params.buffer.length,
      category: cleanCategory,
      tags: params.tags,
      assignedAgents: params.assignedAgents,
      indexStatus: 'INDEXED',
      geminiFileSearchStoreName: null,
      geminiDocumentDisplayName: null,
      pageCount: processed.pageCount,
      chunkCount: processed.chunks.length,
      uploadedAt: nowIso,
      indexedAt: nowIso,
      errorMessage: null,
      isReferenceSeed: false,
    };

    this.store.documents.unshift(record);
    this.store.chunks.push(...processed.chunks);
    await this.persistStore();

    return {
      document: record,
      chunks: processed.chunks,
      geminiPayloadText: processed.geminiPayloadText,
    };
  }

  async updateDocumentMetadata(
    id: string,
    patch: {
      title?: string;
      category?: string;
      tags?: string[];
      assignedAgents?: AgentId[];
    }
  ): Promise<ServerKnowledgeDocument | null> {
    await this.ensureInitialized();
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;

    if (typeof patch.title === 'string' && patch.title.trim()) {
      doc.title = patch.title.trim().slice(0, 180);
    }
    if (typeof patch.category === 'string' && patch.category.trim()) {
      doc.category = patch.category.trim().slice(0, 80);
    }
    if (patch.tags) {
      doc.tags = patch.tags;
    }
    if (patch.assignedAgents) {
      doc.assignedAgents = patch.assignedAgents;
    }

    await this.persistStore();
    return doc;
  }

  async updateIndexingState(
    id: string,
    state: {
      indexStatus: KnowledgeIndexStatus;
      geminiFileSearchStoreName?: string | null;
      geminiDocumentDisplayName?: string | null;
      indexedAt?: string | null;
      errorMessage?: string | null;
    }
  ): Promise<ServerKnowledgeDocument | null> {
    await this.ensureInitialized();
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return null;

    doc.indexStatus = state.indexStatus;
    if (state.geminiFileSearchStoreName !== undefined) {
      doc.geminiFileSearchStoreName = state.geminiFileSearchStoreName;
    }
    if (state.geminiDocumentDisplayName !== undefined) {
      doc.geminiDocumentDisplayName = state.geminiDocumentDisplayName;
    }
    if (state.indexedAt !== undefined) {
      doc.indexedAt = state.indexedAt;
    }
    if (state.errorMessage !== undefined) {
      doc.errorMessage = state.errorMessage;
    }

    await this.persistStore();
    return doc;
  }

  async replaceChunksForDocument(
    id: string,
    pageCount: number,
    chunks: KnowledgeChunkRecord[]
  ): Promise<void> {
    await this.ensureInitialized();
    const doc = this.store.documents.find((d) => d.id === id);
    if (!doc) return;

    this.store.chunks = this.store.chunks.filter((c) => c.documentId !== id);
    this.store.chunks.push(...chunks);
    doc.pageCount = pageCount;
    doc.chunkCount = chunks.length;
    await this.persistStore();
  }

  async deleteDocument(id: string): Promise<ServerKnowledgeDocument | null> {
    await this.ensureInitialized();
    const idx = this.store.documents.findIndex((d) => d.id === id);
    if (idx === -1) return null;

    const [removed] = this.store.documents.splice(idx, 1);
    this.store.chunks = this.store.chunks.filter((c) => c.documentId !== id);

    try {
      const targetPath = resolveSafeUploadPath(removed.storedFileName);
      await fs.unlink(targetPath);
    } catch {
      // Ignore if file already missing on disk
    }

    await this.persistStore();
    return removed;
  }
}

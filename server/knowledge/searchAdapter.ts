import { Type } from '@google/genai';
import {
  buildGeminiAnnotatedDocumentText,
  processKnowledgeDocument,
} from './documentProcessor.ts';
import type { KnowledgeDocumentRepository } from './documentRepository.ts';
import {
  createServerGeminiClient,
  GEMINI_FILE_SEARCH_MODEL,
  isGeminiConfigured,
} from './geminiClient.ts';
import type {
  KnowledgeAgentTestRequest,
  KnowledgeAgentTestResult,
  KnowledgeChunkRecord,
  KnowledgeCitation,
  KnowledgeSearchHit,
  KnowledgeSearchQuery,
  KnowledgeSystemStatus,
  ServerKnowledgeDocument,
} from './types.ts';
import { AGENT_PROFILES } from './types.ts';

export interface KnowledgeSearchAdapter {
  getSystemStatus(): Promise<KnowledgeSystemStatus>;
  searchChunks(params: KnowledgeSearchQuery): Promise<KnowledgeSearchHit[]>;
  syncDocumentToGeminiFileSearch(
    documentId: string,
    precomputedPayloadText?: string
  ): Promise<ServerKnowledgeDocument>;
  reindexDocument(
    documentId: string,
    syncWithGemini: boolean
  ): Promise<ServerKnowledgeDocument>;
  testAgentKnowledge(
    request: KnowledgeAgentTestRequest
  ): Promise<KnowledgeAgentTestResult>;
}

function foldPolishText(input: string): string {
  return input
    .toLowerCase()
    .replace(/ą/g, 'a')
    .replace(/ć/g, 'c')
    .replace(/ę/g, 'e')
    .replace(/ł/g, 'l')
    .replace(/ń/g, 'n')
    .replace(/ó/g, 'o')
    .replace(/ś/g, 's')
    .replace(/ź/g, 'z')
    .replace(/ż/g, 'z');
}

function tokenizeQuery(query: string): string[] {
  return foldPolishText(query)
    .split(/[^a-z0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
}

function buildHighlightedExcerpt(content: string, terms: string[], maxLen = 320): string {
  if (content.length <= maxLen) return content;

  const folded = foldPolishText(content);
  let bestPos = 0;
  for (const term of terms) {
    const idx = folded.indexOf(term);
    if (idx !== -1) {
      bestPos = Math.max(0, idx - 80);
      break;
    }
  }

  const slice = content.slice(bestPos, bestPos + maxLen).trim();
  const prefix = bestPos > 0 ? '...' : '';
  const suffix = bestPos + maxLen < content.length ? '...' : '';
  return `${prefix}${slice}${suffix}`;
}

function scoreChunk(
  chunk: KnowledgeChunkRecord,
  doc: ServerKnowledgeDocument,
  foldedQuery: string,
  terms: string[]
): number {
  const foldedContent = foldPolishText(chunk.content);
  const foldedTitle = foldPolishText(doc.title);
  const foldedSection = foldPolishText(chunk.sectionTitle);
  const foldedTags = foldPolishText(doc.tags.join(' '));

  let score = 0;

  if (foldedQuery && foldedContent.includes(foldedQuery)) {
    score += 45;
  }
  if (foldedQuery && foldedTitle.includes(foldedQuery)) {
    score += 25;
  }

  let matchedTerms = 0;
  for (const term of terms) {
    let termHit = false;
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const contentMatches = foldedContent.match(regex)?.length ?? 0;
    if (contentMatches > 0) {
      score += Math.min(contentMatches, 5) * 8;
      termHit = true;
    }
    if (foldedTitle.includes(term)) {
      score += 10;
      termHit = true;
    }
    if (foldedSection.includes(term)) {
      score += 9;
      termHit = true;
    }
    if (foldedTags.includes(term)) {
      score += 7;
      termHit = true;
    }
    if (termHit) matchedTerms++;
  }

  if (terms.length > 1 && matchedTerms === terms.length) {
    score += 20;
  }

  return score;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class GeminiAndLocalSearchAdapter implements KnowledgeSearchAdapter {
  private readonly repository: KnowledgeDocumentRepository;

  constructor(repository: KnowledgeDocumentRepository) {
    this.repository = repository;
  }

  async getSystemStatus(): Promise<KnowledgeSystemStatus> {
    const docs = await this.repository.listDocuments();
    const chunks = await this.repository.getAllChunks();
    const storeName = await this.repository.getFileSearchStoreName();

    return {
      geminiConfigured: isGeminiConfigured(),
      fileSearchStoreName: storeName,
      totalDocuments: docs.length,
      indexedDocuments: docs.filter(
        (d) => d.indexStatus === 'INDEXED' || d.indexStatus === 'GEMINI_SYNCED'
      ).length,
      geminiSyncedDocuments: docs.filter((d) => d.indexStatus === 'GEMINI_SYNCED').length,
      totalChunks: chunks.length,
    };
  }

  async searchChunks(params: KnowledgeSearchQuery): Promise<KnowledgeSearchHit[]> {
    const docs = await this.repository.listDocuments();
    const allChunks = await this.repository.getAllChunks();

    const docMap = new Map<string, ServerKnowledgeDocument>();
    for (const d of docs) {
      const fullDoc = await this.repository.getDocumentById(d.id);
      if (fullDoc) docMap.set(fullDoc.id, fullDoc);
    }

    const foldedQuery = foldPolishText((params.query || '').trim());
    const terms = tokenizeQuery(params.query || '');
    const limit = Math.min(Math.max(params.limit ?? 30, 1), 100);

    const hits: KnowledgeSearchHit[] = [];

    for (const chunk of allChunks) {
      const doc = docMap.get(chunk.documentId);
      if (!doc) continue;

      if (params.documentId && doc.id !== params.documentId) continue;
      if (params.category && params.category !== 'ALL' && doc.category !== params.category) {
        continue;
      }
      if (params.agentId && !doc.assignedAgents.includes(params.agentId)) {
        continue;
      }
      if (
        params.tag &&
        !doc.tags.some((t) => foldPolishText(t) === foldPolishText(params.tag || ''))
      ) {
        continue;
      }

      const score = foldedQuery ? scoreChunk(chunk, doc, foldedQuery, terms) : 1;
      if (foldedQuery && score === 0) continue;

      hits.push({
        chunkId: chunk.id,
        documentId: doc.id,
        documentTitle: doc.title,
        originalFileName: doc.originalFileName,
        fileType: doc.fileType,
        category: doc.category,
        assignedAgents: [...doc.assignedAgents],
        pageNumber: chunk.pageNumber,
        sectionTitle: chunk.sectionTitle,
        excerpt: buildHighlightedExcerpt(chunk.content, terms),
        score,
        indexStatus: doc.indexStatus,
      });
    }

    hits.sort((a, b) => b.score - a.score || a.pageNumber - b.pageNumber);
    return hits.slice(0, limit);
  }

  private async ensureGeminiFileSearchStore(): Promise<string> {
    const existing = await this.repository.getFileSearchStoreName();
    const ai = createServerGeminiClient();

    if (existing) {
      try {
        await ai.fileSearchStores.get({ name: existing });
        return existing;
      } catch {
        // Store no longer exists remotely; create a fresh one below
      }
    }

    const created = await ai.fileSearchStores.create({
      config: {
        displayName: 'milvita-commander-knowledge-center',
      },
    });
    if (!created.name) {
      throw new Error('Gemini API nie zwróciło nazwy utworzonego File Search Store.');
    }
    await this.repository.setFileSearchStoreName(created.name);
    return created.name;
  }

  async syncDocumentToGeminiFileSearch(
    documentId: string,
    precomputedPayloadText?: string
  ): Promise<ServerKnowledgeDocument> {
    const doc = await this.repository.getDocumentById(documentId);
    if (!doc) {
      throw new Error(`Nie znaleziono dokumentu o ID: ${documentId}`);
    }

    if (!isGeminiConfigured()) {
      throw new Error(
        'Brak klucza GEMINI_API_KEY na serwerze. Dokument pozostaje w indeksie lokalnym.'
      );
    }

    await this.repository.updateIndexingState(doc.id, {
      indexStatus: 'PROCESSING',
      errorMessage: null,
    });

    try {
      const storeName = await this.ensureGeminiFileSearchStore();
      const ai = createServerGeminiClient();

      let payloadText = precomputedPayloadText;
      if (!payloadText) {
        const chunks = await this.repository.getDocumentChunks(doc.id);
        const pageMap = new Map<number, { sectionTitle: string; parts: string[] }>();
        for (const chunk of chunks) {
          const entry = pageMap.get(chunk.pageNumber);
          if (!entry) {
            pageMap.set(chunk.pageNumber, {
              sectionTitle: chunk.sectionTitle,
              parts: [chunk.content],
            });
          } else {
            entry.parts.push(chunk.content);
          }
        }
        const pages = Array.from(pageMap.entries())
          .sort((a, b) => a[0] - b[0])
          .map(([pageNumber, data]) => ({
            pageNumber,
            sectionTitle: data.sectionTitle,
            text: data.parts.join('\n\n'),
          }));
        payloadText = buildGeminiAnnotatedDocumentText(
          doc.title,
          doc.originalFileName,
          doc.category,
          pages
        );
      }

      const displayName = `${doc.id} :: ${doc.title}`.slice(0, 120);
      const blob = new Blob([payloadText], { type: 'text/plain; charset=utf-8' });

      let operation = await ai.fileSearchStores.uploadToFileSearchStore({
        fileSearchStoreName: storeName,
        file: blob,
        config: {
          displayName,
          mimeType: 'text/plain',
          customMetadata: [
            { key: 'documentId', stringValue: doc.id },
            { key: 'category', stringValue: doc.category },
            { key: 'originalFileName', stringValue: doc.originalFileName },
          ],
        },
      });

      const startedAt = Date.now();
      while (!operation.done) {
        if (Date.now() - startedAt > 45000) {
          throw new Error('Przekroczono czas oczekiwania na indeksowanie Gemini File Search.');
        }
        await sleep(1500);
        operation = await ai.operations.get({ operation });
      }

      if (operation.error) {
        const errMsg =
          typeof operation.error === 'object' && 'message' in operation.error
            ? String((operation.error as { message?: unknown }).message)
            : 'Nieznany błąd operacji Gemini File Search.';
        throw new Error(errMsg);
      }

      const updated = await this.repository.updateIndexingState(doc.id, {
        indexStatus: 'GEMINI_SYNCED',
        geminiFileSearchStoreName: storeName,
        geminiDocumentDisplayName: displayName,
        indexedAt: new Date().toISOString(),
        errorMessage: null,
      });

      if (!updated) {
        throw new Error('Dokument został usunięty w trakcie indeksowania.');
      }
      return updated;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Błąd synchronizacji Gemini File Search.';
      await this.repository.updateIndexingState(doc.id, {
        indexStatus: 'ERROR',
        errorMessage: message,
      });
      throw new Error(message);
    }
  }

  async reindexDocument(
    documentId: string,
    syncWithGemini: boolean
  ): Promise<ServerKnowledgeDocument> {
    const doc = await this.repository.getDocumentById(documentId);
    if (!doc) {
      throw new Error(`Nie znaleziono dokumentu o ID: ${documentId}`);
    }

    const buffer = await this.repository.readDocumentBuffer(doc);
    const processed = await processKnowledgeDocument({
      documentId: doc.id,
      title: doc.title,
      originalFileName: doc.originalFileName,
      category: doc.category,
      fileType: doc.fileType,
      buffer,
    });

    await this.repository.replaceChunksForDocument(
      doc.id,
      processed.pageCount,
      processed.chunks
    );

    if (syncWithGemini) {
      return this.syncDocumentToGeminiFileSearch(doc.id, processed.geminiPayloadText);
    }

    const updated = await this.repository.updateIndexingState(doc.id, {
      indexStatus: 'INDEXED',
      indexedAt: new Date().toISOString(),
      errorMessage: null,
    });
    if (!updated) {
      throw new Error('Nie znaleziono dokumentu po reindeksacji.');
    }
    return updated;
  }

  async testAgentKnowledge(
    request: KnowledgeAgentTestRequest
  ): Promise<KnowledgeAgentTestResult> {
    const startMs = Date.now();
    const doc = await this.repository.getDocumentById(request.documentId);
    if (!doc) {
      throw new Error(`Nie znaleziono dokumentu o ID: ${request.documentId}`);
    }

    const agent = AGENT_PROFILES[request.agentId];
    if (!agent) {
      throw new Error(`Nieznany identyfikator agenta: ${request.agentId}`);
    }

    const cleanQuestion = request.question.trim();
    if (!cleanQuestion) {
      throw new Error('Pytanie testowe dla agenta nie może być puste.');
    }

    const docChunks = await this.repository.getDocumentChunks(doc.id);
    if (docChunks.length === 0) {
      throw new Error('Wybrany dokument nie posiada zindeksowanych fragmentów tekstowych.');
    }

    const rankedHits = await this.searchChunks({
      query: cleanQuestion,
      documentId: doc.id,
      limit: 6,
    });

    // Deterministic local excerpt mode — explicitly labeled without faking AI
    if (request.mode === 'LOCAL_EXCERPT_ONLY') {
      const chosenHits = rankedHits.length > 0 ? rankedHits.slice(0, 3) : [];
      const citations: KnowledgeCitation[] = chosenHits.map((h) => ({
        documentId: doc.id,
        documentTitle: doc.title,
        originalFileName: doc.originalFileName,
        pageNumber: h.pageNumber,
        sectionTitle: h.sectionTitle,
        excerpt: h.excerpt,
      }));

      const answer =
        citations.length > 0
          ? `[TRYB INDEKSU LOKALNEGO — ${agent.name}] Odnaleziono ${citations.length} pasujące fragmenty w dokumencie "${doc.title}":\n\n` +
            citations
              .map(
                (c, i) =>
                  `${i + 1}. Strona ${c.pageNumber} (${c.sectionTitle}): "${c.excerpt}"`
              )
              .join('\n\n')
          : `[TRYB INDEKSU LOKALNEGO — ${agent.name}] Nie odnaleziono w dokumencie "${doc.title}" dokładnych dopasowań słów kluczowych dla pytania: "${cleanQuestion}".`;

      return {
        agentId: agent.id,
        agentName: agent.name,
        documentId: doc.id,
        documentTitle: doc.title,
        question: cleanQuestion,
        answer,
        mode: 'LOCAL_EXCERPT_ONLY',
        citations,
        groundedByGemini: false,
        executionTimeMs: Date.now() - startMs,
        timestamp: new Date().toISOString(),
      };
    }

    // Real Gemini API mode (GEMINI_FILE_SEARCH)
    if (!isGeminiConfigured()) {
      throw new Error(
        'Brak klucza GEMINI_API_KEY po stronie serwera. Ustaw GEMINI_API_KEY w sekretach projektu lub użyj trybu "Indeks lokalny (fragmenty)".'
      );
    }

    const ai = createServerGeminiClient();

    // Prepare candidate chunks (top ranked + early context chunks up to 8 chunks)
    const candidateChunkMap = new Map<string, KnowledgeChunkRecord>();
    for (const hit of rankedHits) {
      const found = docChunks.find((c) => c.id === hit.chunkId);
      if (found) candidateChunkMap.set(found.id, found);
    }
    for (const chunk of docChunks.slice(0, 4)) {
      if (candidateChunkMap.size >= 8) break;
      candidateChunkMap.set(chunk.id, chunk);
    }
    const candidateChunks = Array.from(candidateChunkMap.values()).sort(
      (a, b) => a.pageNumber - b.pageNumber || a.charStart - b.charStart
    );

    const isFileSearchSynced =
      doc.indexStatus === 'GEMINI_SYNCED' && Boolean(doc.geminiFileSearchStoreName);

    let answerText = '';
    let selectedChunkIds: string[] = [];

    if (isFileSearchSynced && doc.geminiFileSearchStoreName) {
      // Primary path: Native Gemini File Search Tool grounding against the server FileSearchStore
      const systemInstruction = [
        `Jesteś wyspecjalizowanym agentem MILVITA: ${agent.name} (${agent.code}).`,
        `Specjalizacja: ${agent.specialization}.`,
        `Odpowiadasz wyłącznie na podstawie dokumentu "${doc.title}" (${doc.originalFileName}) pobranego przez narzędzie File Search.`,
        'ZASADY KRYTYCZNE:',
        '1. Jeśli odpowiedź nie wynika wprost z dokumentu, napisz wyraźnie czego brakuje w dokumencie — nie zgaduj.',
        '2. W treści odpowiedzi podawaj dokładny numer strony i sekcję w formacie [Str. X — Sekcja].',
        '3. Odpowiadaj po polsku, zwięźle i technicznie.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: GEMINI_FILE_SEARCH_MODEL,
        contents: [
          `Dokument docelowy: "${doc.title}" (ID: ${doc.id}, plik: ${doc.originalFileName}).`,
          `Pytanie użytkownika: ${cleanQuestion}`,
        ].join('\n\n'),
        config: {
          systemInstruction,
          temperature: 0.15,
          tools: [
            {
              fileSearch: {
                fileSearchStoreNames: [doc.geminiFileSearchStoreName],
              },
            },
          ],
        },
      });

      answerText = (response.text || '').trim();
      if (!answerText) {
        throw new Error('Gemini API zwróciło pustą odpowiedź dla narzędzia File Search.');
      }

      // Extract cited page numbers from grounding chunks or answer markers
      const referencedPages = new Set<number>();
      const pagePattern = /(?:\[?\s*STRONA\s+(\d+)|Str\.\s*(\d+)|stronie\s+(\d+)|strona\s+(\d+))/gi;

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      for (const gc of groundingChunks) {
        const retrievedText =
          (gc as { retrievedContext?: { text?: string } }).retrievedContext?.text || '';
        for (const match of retrievedText.matchAll(pagePattern)) {
          const num = Number(match[1] || match[2] || match[3] || match[4]);
          if (Number.isFinite(num) && num >= 1) referencedPages.add(num);
        }
      }
      for (const match of answerText.matchAll(pagePattern)) {
        const num = Number(match[1] || match[2] || match[3] || match[4]);
        if (Number.isFinite(num) && num >= 1) referencedPages.add(num);
      }

      const matchedByPage = docChunks.filter((c) => referencedPages.has(c.pageNumber));
      if (matchedByPage.length > 0) {
        selectedChunkIds = matchedByPage.slice(0, 4).map((c) => c.id);
      } else {
        selectedChunkIds = rankedHits.slice(0, 3).map((h) => h.chunkId);
      }
    } else {
      // Secondary Gemini path: Document is indexed locally in server chunks -> send verified page chunks with strict JSON citation schema
      const serializedChunks = candidateChunks
        .map(
          (c) =>
            `[CHUNK_ID=${c.id} | STRONA=${c.pageNumber} | SEKCJA=${c.sectionTitle}]\n${c.content}`
        )
        .join('\n\n---\n\n');

      const response = await ai.models.generateContent({
        model: GEMINI_FILE_SEARCH_MODEL,
        contents: [
          `Dokument: "${doc.title}" (${doc.originalFileName})`,
          `Pytanie do agenta ${agent.name}: ${cleanQuestion}`,
          `Zweryfikowane fragmenty dokumentu:\n\n${serializedChunks}`,
        ].join('\n\n'),
        config: {
          systemInstruction: [
            `Jesteś agentem ${agent.name} (${agent.code}) w systemie MILVITA COMMANDER.`,
            `Specjalizacja: ${agent.specialization}.`,
            'Odpowiadaj wyłącznie na podstawie przekazanych fragmentów dokumentu. Jeśli dokument nie zawiera odpowiedzi, wskaż to wprost.',
            'Zwróć poprawny JSON zawierający pole "answer" (odpowiedź po polsku z powołaniem na numer strony) oraz "citedChunkIds" (lista użytych CHUNK_ID).',
          ].join('\n'),
          temperature: 0.15,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              citedChunkIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['answer', 'citedChunkIds'],
          },
        },
      });

      const rawJson = (response.text || '').trim();
      const parsed = JSON.parse(rawJson) as {
        answer?: string;
        citedChunkIds?: string[];
      };
      answerText = (parsed.answer || '').trim();
      selectedChunkIds = Array.isArray(parsed.citedChunkIds) ? parsed.citedChunkIds : [];
      if (!answerText) {
        throw new Error('Gemini API nie wygenerowało odpowiedzi.');
      }
    }

    const terms = tokenizeQuery(cleanQuestion);
    const citationChunks: KnowledgeChunkRecord[] = [];
    for (const cid of selectedChunkIds) {
      const found = docChunks.find((c) => c.id === cid);
      if (found && !citationChunks.some((x) => x.id === found.id)) {
        citationChunks.push(found);
      }
    }
    if (citationChunks.length === 0) {
      for (const hit of rankedHits.slice(0, 2)) {
        const found = docChunks.find((c) => c.id === hit.chunkId);
        if (found) citationChunks.push(found);
      }
    }
    if (citationChunks.length === 0 && docChunks[0]) {
      citationChunks.push(docChunks[0]);
    }

    const citations: KnowledgeCitation[] = citationChunks.map((c) => ({
      documentId: doc.id,
      documentTitle: doc.title,
      originalFileName: doc.originalFileName,
      pageNumber: c.pageNumber,
      sectionTitle: c.sectionTitle,
      excerpt: buildHighlightedExcerpt(c.content, terms, 340),
    }));

    return {
      agentId: agent.id,
      agentName: agent.name,
      documentId: doc.id,
      documentTitle: doc.title,
      question: cleanQuestion,
      answer: answerText,
      mode: 'GEMINI_FILE_SEARCH',
      modelUsed: GEMINI_FILE_SEARCH_MODEL,
      citations,
      groundedByGemini: true,
      executionTimeMs: Date.now() - startMs,
      timestamp: new Date().toISOString(),
    };
  }
}

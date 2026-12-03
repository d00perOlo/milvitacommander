import type {
  AgentId,
  KnowledgeAgentTestResult,
  KnowledgeChunk,
  KnowledgeDocument,
  KnowledgeSearchHit,
  KnowledgeSystemStatus,
} from '../types/milvita';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`Nieprawidłowa odpowiedź serwera (${res.status}).`);
    }
  }

  if (!res.ok) {
    const errMessage =
      typeof data.error === 'string' && data.error
        ? data.error
        : `Żądanie API zakończone błędem HTTP ${res.status}.`;
    throw new Error(errMessage);
  }

  return data as T;
}

export async function getKnowledgeStatus(): Promise<KnowledgeSystemStatus> {
  const res = await fetch('/api/knowledge/status');
  return parseJsonResponse<KnowledgeSystemStatus>(res);
}

export async function listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
  const res = await fetch('/api/knowledge/documents');
  const data = await parseJsonResponse<{ documents: KnowledgeDocument[] }>(res);
  return data.documents;
}

export async function getKnowledgeDocumentDetail(
  documentId: string
): Promise<{ document: KnowledgeDocument; chunks: KnowledgeChunk[] }> {
  const res = await fetch(`/api/knowledge/documents/${encodeURIComponent(documentId)}`);
  return parseJsonResponse<{ document: KnowledgeDocument; chunks: KnowledgeChunk[] }>(res);
}

export async function uploadKnowledgeDocument(payload: {
  file: File;
  title: string;
  category: string;
  tags: string[];
  assignedAgents: AgentId[];
  syncGemini: boolean;
}): Promise<{ document: KnowledgeDocument; chunksCount: number; warning: string | null }> {
  const formData = new FormData();
  formData.append('file', payload.file);
  formData.append('title', payload.title);
  formData.append('category', payload.category);
  formData.append('tags', JSON.stringify(payload.tags));
  formData.append('assignedAgents', JSON.stringify(payload.assignedAgents));
  formData.append('syncGemini', String(payload.syncGemini));

  const res = await fetch('/api/knowledge/documents', {
    method: 'POST',
    body: formData,
  });

  return parseJsonResponse<{
    document: KnowledgeDocument;
    chunksCount: number;
    warning: string | null;
  }>(res);
}

export async function updateKnowledgeDocument(
  documentId: string,
  patch: {
    title?: string;
    category?: string;
    tags?: string[];
    assignedAgents?: AgentId[];
  }
): Promise<KnowledgeDocument> {
  const res = await fetch(`/api/knowledge/documents/${encodeURIComponent(documentId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = await parseJsonResponse<{ document: KnowledgeDocument }>(res);
  return data.document;
}

export async function reindexKnowledgeDocument(
  documentId: string,
  syncGemini: boolean
): Promise<KnowledgeDocument> {
  const res = await fetch(`/api/knowledge/documents/${encodeURIComponent(documentId)}/reindex`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ syncGemini }),
  });
  const data = await parseJsonResponse<{ document: KnowledgeDocument }>(res);
  return data.document;
}

export async function deleteKnowledgeDocument(documentId: string): Promise<string> {
  const res = await fetch(`/api/knowledge/documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  });
  const data = await parseJsonResponse<{ deletedId: string }>(res);
  return data.deletedId;
}

export async function searchKnowledgeChunks(params: {
  q: string;
  category?: string;
  tag?: string;
  agentId?: AgentId | 'ALL';
  documentId?: string;
}): Promise<KnowledgeSearchHit[]> {
  const sp = new URLSearchParams();
  if (params.q.trim()) sp.set('q', params.q.trim());
  if (params.category && params.category !== 'ALL') sp.set('category', params.category);
  if (params.tag) sp.set('tag', params.tag);
  if (params.agentId && params.agentId !== 'ALL') sp.set('agentId', params.agentId);
  if (params.documentId) sp.set('documentId', params.documentId);

  const res = await fetch(`/api/knowledge/search?${sp.toString()}`);
  const data = await parseJsonResponse<{ hits: KnowledgeSearchHit[] }>(res);
  return data.hits;
}

export async function testAgentKnowledge(payload: {
  documentId: string;
  agentId: AgentId;
  question: string;
  mode: 'GEMINI_FILE_SEARCH' | 'LOCAL_EXCERPT_ONLY';
}): Promise<KnowledgeAgentTestResult> {
  const res = await fetch('/api/knowledge/agent-test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonResponse<KnowledgeAgentTestResult>(res);
}

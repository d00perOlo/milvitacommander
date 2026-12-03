import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import {
  detectAndValidateFileType,
  DocumentValidationError,
  MAX_KNOWLEDGE_UPLOAD_BYTES,
  sanitizeDisplayFileName,
} from './documentProcessor.ts';
import {
  KnowledgeDocumentRepository,
  sanitizeAssignedAgents,
  sanitizeTags,
  toPublicDocument,
} from './documentRepository.ts';
import { isGeminiConfigured } from './geminiClient.ts';
import { GeminiAndLocalSearchAdapter } from './searchAdapter.ts';
import type { AgentId } from './types.ts';
import { VALID_AGENT_IDS } from './types.ts';

export function createKnowledgeRouter() {
  const router = express.Router();
  const repository = new KnowledgeDocumentRepository();
  const searchAdapter = new GeminiAndLocalSearchAdapter(repository);

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: MAX_KNOWLEDGE_UPLOAD_BYTES,
      files: 1,
    },
  });

  router.get('/status', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const status = await searchAdapter.getSystemStatus();
      res.json(status);
    } catch (err) {
      next(err);
    }
  });

  router.get('/documents', async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const documents = await repository.listDocuments();
      res.json({ documents });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/documents',
    upload.single('file'),
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const file = req.file;
        if (!file) {
          throw new DocumentValidationError('Nie załączono pliku dokumentu.');
        }

        const safeOriginalName = sanitizeDisplayFileName(file.originalname);
        const fileType = detectAndValidateFileType(
          safeOriginalName,
          file.mimetype,
          file.buffer
        );

        const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
        const title = rawTitle || safeOriginalName.replace(/\.[^.]+$/, '');
        const category =
          typeof req.body?.category === 'string' && req.body.category.trim()
            ? req.body.category.trim()
            : 'Ogólne';
        const tags = sanitizeTags(req.body?.tags);
        const assignedAgents = sanitizeAssignedAgents(req.body?.assignedAgents);
        const syncGemini =
          req.body?.syncGemini === 'true' || req.body?.syncGemini === true;

        const created = await repository.createDocument({
          title,
          originalFileName: safeOriginalName,
          fileType,
          mimeType: file.mimetype || 'application/octet-stream',
          buffer: file.buffer,
          category,
          tags,
          assignedAgents,
        });

        let finalDoc = created.document;
        let warning: string | null = null;

        if (syncGemini) {
          if (isGeminiConfigured()) {
            try {
              finalDoc = await searchAdapter.syncDocumentToGeminiFileSearch(
                created.document.id,
                created.geminiPayloadText
              );
            } catch (syncErr) {
              const refreshed = await repository.getDocumentById(created.document.id);
              if (refreshed) finalDoc = refreshed;
              warning =
                syncErr instanceof Error
                  ? syncErr.message
                  : 'Błąd synchronizacji z Gemini File Search.';
            }
          } else {
            warning =
              'Dokument został zapisany i zindeksowany lokalnie. Synchronizacja Gemini File Search wymaga ustawienia GEMINI_API_KEY po stronie serwera.';
          }
        }

        res.status(201).json({
          document: toPublicDocument(finalDoc),
          chunksCount: created.chunks.length,
          warning,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get('/documents/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '');
      const doc = await repository.getDocumentById(id);
      if (!doc) {
        res.status(404).json({ error: 'Nie znaleziono żądanego dokumentu.' });
        return;
      }
      const chunks = await repository.getDocumentChunks(doc.id);
      res.json({
        document: toPublicDocument(doc),
        chunks,
      });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/documents/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '');
      const patch: {
        title?: string;
        category?: string;
        tags?: string[];
        assignedAgents?: AgentId[];
      } = {};

      if (typeof req.body?.title === 'string') {
        if (!req.body.title.trim()) {
          throw new DocumentValidationError('Tytuł dokumentu nie może być pusty.');
        }
        patch.title = req.body.title.trim();
      }
      if (typeof req.body?.category === 'string') {
        if (!req.body.category.trim()) {
          throw new DocumentValidationError('Kategoria dokumentu nie może być pusta.');
        }
        patch.category = req.body.category.trim();
      }
      if (req.body?.tags !== undefined) {
        patch.tags = sanitizeTags(req.body.tags);
      }
      if (req.body?.assignedAgents !== undefined) {
        patch.assignedAgents = sanitizeAssignedAgents(req.body.assignedAgents);
      }

      const updated = await repository.updateDocumentMetadata(id, patch);
      if (!updated) {
        res.status(404).json({ error: 'Nie znaleziono dokumentu do aktualizacji.' });
        return;
      }

      res.json({ document: toPublicDocument(updated) });
    } catch (err) {
      next(err);
    }
  });

  router.post(
    '/documents/:id/reindex',
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        const id = String(req.params.id || '');
        const existing = await repository.getDocumentById(id);
        if (!existing) {
          res.status(404).json({ error: 'Nie znaleziono dokumentu do reindeksacji.' });
          return;
        }

        const wantGemini = req.body?.syncGemini !== false && isGeminiConfigured();
        if (req.body?.syncGemini === true && !isGeminiConfigured()) {
          res.status(503).json({
            error:
              'Brak klucza GEMINI_API_KEY po stronie serwera — nie można zsynchronizować z Gemini File Search.',
          });
          return;
        }

        const updated = await searchAdapter.reindexDocument(id, wantGemini);
        res.json({ document: toPublicDocument(updated) });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete('/documents/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '');
      const removed = await repository.deleteDocument(id);
      if (!removed) {
        res.status(404).json({ error: 'Nie znaleziono dokumentu do usunięcia.' });
        return;
      }
      res.json({ deletedId: removed.id });
    } catch (err) {
      next(err);
    }
  });

  router.get('/search', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const query = typeof req.query.q === 'string' ? req.query.q : '';
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const tag = typeof req.query.tag === 'string' ? req.query.tag : undefined;
      const documentId =
        typeof req.query.documentId === 'string' ? req.query.documentId : undefined;
      const rawAgent = typeof req.query.agentId === 'string' ? req.query.agentId : '';
      const agentId = VALID_AGENT_IDS.includes(rawAgent as AgentId)
        ? (rawAgent as AgentId)
        : undefined;
      const limit =
        typeof req.query.limit === 'string' ? Number(req.query.limit) : undefined;

      const hits = await searchAdapter.searchChunks({
        query,
        category,
        tag,
        agentId,
        documentId,
        limit: Number.isFinite(limit) ? limit : 40,
      });

      res.json({ hits });
    } catch (err) {
      next(err);
    }
  });

  router.post('/agent-test', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const documentId =
        typeof req.body?.documentId === 'string' ? req.body.documentId.trim() : '';
      const agentId =
        typeof req.body?.agentId === 'string' ? (req.body.agentId.trim() as AgentId) : '';
      const question =
        typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const mode =
        req.body?.mode === 'LOCAL_EXCERPT_ONLY'
          ? 'LOCAL_EXCERPT_ONLY'
          : 'GEMINI_FILE_SEARCH';

      if (!documentId) {
        throw new DocumentValidationError('Wybierz dokument do testu wiedzy agenta.');
      }
      if (!VALID_AGENT_IDS.includes(agentId as AgentId)) {
        throw new DocumentValidationError('Wybierz prawidłowego agenta AI.');
      }
      if (!question) {
        throw new DocumentValidationError('Wpisz pytanie testowe dla agenta.');
      }

      if (mode === 'GEMINI_FILE_SEARCH' && !isGeminiConfigured()) {
        res.status(503).json({
          error:
            'Brak klucza GEMINI_API_KEY po stronie serwera. Skonfiguruj sekret GEMINI_API_KEY lub przełącz tryb na "Indeks lokalny (fragmenty)".',
        });
        return;
      }

      const result = await searchAdapter.testAgentKnowledge({
        documentId,
        agentId: agentId as AgentId,
        question,
        mode,
      });

      res.json(result);
    } catch (err) {
      if (
        err instanceof Error &&
        !((err as { statusCode?: number }).statusCode) &&
        req.body?.mode !== 'LOCAL_EXCERPT_ONLY' &&
        isGeminiConfigured()
      ) {
        res.status(502).json({
          error: `Błąd zapytania Gemini File Search: ${err.message}`,
        });
        return;
      }
      next(err);
    }
  });

  // Router-level error handler (Multer + Validation + Unexpected)
  router.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'Plik przekracza maksymalny limit 15 MB.' });
        return;
      }
      res.status(400).json({ error: `Błąd przesyłania pliku: ${err.message}` });
      return;
    }

    if (err instanceof DocumentValidationError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }

    const message = err instanceof Error ? err.message : 'Wewnętrzny błąd serwera.';
    res.status(500).json({ error: message });
  });

  return router;
}

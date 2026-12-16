import type {
  PersistenceArchitectureStatus,
  ServerKnowledgeDocument,
  ServerKnowledgeStoreData,
} from '../types.ts';
import type {
  DocumentBlobStorageAdapter,
  ExternalDocumentRegistryAdapter,
  KnowledgePersistenceBundle,
  MetadataStoreAdapter,
} from './interfaces.ts';
import {
  DeferredAirtableRegistryAdapter,
  LocalFilesystemBlobStorageAdapter,
  LocalJsonMetadataStoreAdapter,
} from './localAdapters.ts';

/**
 * Migration blueprint for Google Cloud Storage (GCS) bucket storage.
 * Driver activation target: KNOWLEDGE_STORAGE_DRIVER=gcs (requires @google-cloud/storage & GCS_KNOWLEDGE_BUCKET).
 */
export class GcsBlobStorageBlueprintAdapter implements DocumentBlobStorageAdapter {
  readonly driverName = 'GCS_BUCKET_BLUEPRINT';
  private readonly bucketName: string;

  constructor(bucketName = process.env.GCS_KNOWLEDGE_BUCKET || 'milvita-knowledge-vault') {
    this.bucketName = bucketName;
  }

  async ensureReady(): Promise<void> {
    throw new Error(
      `Sterownik GCS (${this.bucketName}) jest przygotowany jako blueprint migracyjny — nie włączono jeszcze SDK chmurowego.`
    );
  }

  async saveBlob(storedFileName: string, _buffer: Buffer): Promise<string> {
    return `gs://${this.bucketName}/documents/${storedFileName}`;
  }

  async readBlob(_storedFileName: string): Promise<Buffer> {
    throw new Error('Sterownik GCS nie jest jeszcze aktywny w tym środowisku.');
  }

  async deleteBlob(_storedFileName: string): Promise<void> {
    throw new Error('Sterownik GCS nie jest jeszcze aktywny w tym środowisku.');
  }
}

/**
 * Migration blueprint for Cloud SQL (PostgreSQL) / Firestore metadata + document_versions table.
 * Driver activation target: KNOWLEDGE_METADATA_DRIVER=cloudsql | firestore.
 */
export class CloudMetadataStoreBlueprintAdapter implements MetadataStoreAdapter {
  readonly driverName = 'CLOUD_SQL_FIRESTORE_BLUEPRINT';

  async loadStore(): Promise<ServerKnowledgeStoreData | null> {
    throw new Error(
      'Sterownik Cloud SQL / Firestore dla metadanych Knowledge Center oczekuje na konfigurację bazy chmurowej.'
    );
  }

  async saveStore(_store: ServerKnowledgeStoreData): Promise<void> {
    throw new Error(
      'Sterownik Cloud SQL / Firestore dla metadanych Knowledge Center oczekuje na konfigurację bazy chmurowej.'
    );
  }
}

/**
 * Migration blueprint for Airtable MILVITA_KNOWLEDGE_REGISTRY synchronization via Make webhook or PAT.
 * Driver activation target: KNOWLEDGE_REGISTRY_DRIVER=airtable (deferred per Etap 2).
 */
export class AirtableRegistryBlueprintAdapter implements ExternalDocumentRegistryAdapter {
  readonly driverName = 'AIRTABLE_MILVITA_BLUEPRINT';

  async registerDocumentMetadata(_doc: ServerKnowledgeDocument): Promise<{
    airtableSyncStatus: ServerKnowledgeDocument['airtableSyncStatus'];
    note: string;
  }> {
    return {
      airtableSyncStatus: 'READY_FOR_SYNC',
      note: 'Gotowy schemat rekordu Airtable (Title, FileType, Categories, Agents, Version, ValidUntil, OcrStatus).',
    };
  }

  async syncDocumentUpdate(_doc: ServerKnowledgeDocument): Promise<void> {
    // Blueprint: Upsert record into Airtable table KNOWLEDGE_REGISTRY via Make / Airtable API
  }

  async removeDocumentEntry(_documentId: string): Promise<void> {
    // Blueprint: Mark record ARCHIVED in Airtable table KNOWLEDGE_REGISTRY
  }
}

export function getPersistenceAdapters(): KnowledgePersistenceBundle {
  const storageDriver = (process.env.KNOWLEDGE_STORAGE_DRIVER || 'local').toLowerCase();
  const metadataDriver = (process.env.KNOWLEDGE_METADATA_DRIVER || 'local').toLowerCase();
  const registryDriver = (process.env.KNOWLEDGE_REGISTRY_DRIVER || 'deferred_airtable').toLowerCase();

  // Keep local adapters active while preserving clean swap boundaries for Cloud Storage & Cloud SQL/Firestore
  const blobStorage: DocumentBlobStorageAdapter =
    storageDriver === 'gcs_strict'
      ? new GcsBlobStorageBlueprintAdapter()
      : new LocalFilesystemBlobStorageAdapter();

  const metadataStore: MetadataStoreAdapter =
    metadataDriver === 'cloudsql_strict'
      ? new CloudMetadataStoreBlueprintAdapter()
      : new LocalJsonMetadataStoreAdapter();

  const externalRegistry: ExternalDocumentRegistryAdapter =
    registryDriver === 'airtable_blueprint'
      ? new AirtableRegistryBlueprintAdapter()
      : new DeferredAirtableRegistryAdapter();

  return {
    blobStorage,
    metadataStore,
    externalRegistry,
    describeArchitecture(): PersistenceArchitectureStatus {
      return {
        blobStorageDriver: blobStorage.driverName,
        metadataStoreDriver: metadataStore.driverName,
        registryDriver: externalRegistry.driverName,
        migrationTargets: {
          blobStorage: 'Google Cloud Storage (gs://milvita-knowledge-vault/documents/*)',
          metadataDatabase: 'Cloud SQL PostgreSQL / Firestore (documents + document_versions + chunks)',
          milvitaRegistry: 'Airtable MILVITA_KNOWLEDGE_REGISTRY (synchronizacja przez Make na kolejnym etapie)',
        },
      };
    },
  };
}

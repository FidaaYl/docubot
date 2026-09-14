import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { config } from '../config.js';
import { DocumentChunk, SearchResult, QueryLog } from '../types/index.js';
import { logger } from '../utils/logger.js';

export class VectorStore {
  private db: Database.Database;

  constructor(dbPath: string = config.DATABASE_PATH) {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbPath);
    this.initTables();
  }

  private initTables(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        source TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        chunk_count INTEGER DEFAULT 0,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS chunks (
        id TEXT PRIMARY KEY,
        source TEXT NOT NULL,
        doc_title TEXT NOT NULL,
        section TEXT NOT NULL,
        content TEXT NOT NULL,
        embedding_json TEXT NOT NULL,
        token_count INTEGER DEFAULT 0,
        FOREIGN KEY (source) REFERENCES documents(source) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS queries (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        query TEXT NOT NULL,
        answer TEXT NOT NULL,
        sources_json TEXT NOT NULL,
        rating TEXT,
        escalated INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_chunks_source ON chunks(source);
    `);
  }

  /**
   * Adds or updates chunks in the database
   */
  public addChunks(chunks: DocumentChunk[]): void {
    if (chunks.length === 0) return;

    const source = chunks[0].source;
    const title = chunks[0].docTitle;

    const upsertDoc = this.db.prepare(`
      INSERT INTO documents (source, title, chunk_count, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(source) DO UPDATE SET
        title = excluded.title,
        chunk_count = excluded.chunk_count,
        updated_at = CURRENT_TIMESTAMP
    `);

    const insertChunk = this.db.prepare(`
      INSERT INTO chunks (id, source, doc_title, section, content, embedding_json, token_count)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        content = excluded.content,
        embedding_json = excluded.embedding_json,
        token_count = excluded.token_count
    `);

    const deleteOldChunks = this.db.prepare(`DELETE FROM chunks WHERE source = ?`);

    const transaction = this.db.transaction((items: DocumentChunk[]) => {
      upsertDoc.run(source, title, items.length);
      deleteOldChunks.run(source);
      for (const chunk of items) {
        insertChunk.run(
          chunk.id,
          chunk.source,
          chunk.docTitle,
          chunk.section,
          chunk.content,
          JSON.stringify(chunk.embedding || []),
          chunk.tokenCount || 0
        );
      }
    });

    transaction(chunks);
    logger.success(`Indexed ${chunks.length} chunks for document: "${title}"`);
  }

  /**
   * Performs cosine similarity search against stored embeddings
   */
  public search(queryEmbedding: number[], topK = 3): SearchResult[] {
    const rows = this.db.prepare(`
      SELECT id, source, doc_title, section, content, embedding_json, token_count
      FROM chunks
    `).all() as Array<{
      id: string;
      source: string;
      doc_title: string;
      section: string;
      content: string;
      embedding_json: string;
      token_count: number;
    }>;

    const results: SearchResult[] = [];

    for (const row of rows) {
      try {
        const chunkEmbedding: number[] = JSON.parse(row.embedding_json);
        if (chunkEmbedding.length === 0) continue;

        const similarity = this.cosineSimilarity(queryEmbedding, chunkEmbedding);
        results.push({
          chunk: {
            id: row.id,
            source: row.source,
            docTitle: row.doc_title,
            section: row.section,
            content: row.content,
            tokenCount: row.token_count,
          },
          similarity,
        });
      } catch (err) {
        logger.error(`Error parsing embedding for chunk ${row.id}`, err);
      }
    }

    results.sort((a, b) => b.similarity - a.similarity);
    return results.slice(0, topK);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;

    let dot = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    if (denominator === 0) return 0;
    return dot / denominator;
  }

  public listDocuments(): Array<{ source: string; title: string; chunk_count: number; updated_at: string }> {
    return this.db.prepare(`
      SELECT source, title, chunk_count, updated_at
      FROM documents
      ORDER BY updated_at DESC
    `).all() as Array<{ source: string; title: string; chunk_count: number; updated_at: string }>;
  }

  public logQuery(
    id: string,
    userId: string,
    query: string,
    answer: string,
    sources: unknown[],
    escalated = false
  ): void {
    this.db.prepare(`
      INSERT INTO queries (id, user_id, query, answer, sources_json, escalated)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, userId, query, answer, JSON.stringify(sources), escalated ? 1 : 0);
  }

  public recordFeedback(queryId: string, rating: 'helpful' | 'unhelpful'): boolean {
    const info = this.db.prepare(`
      UPDATE queries SET rating = ? WHERE id = ?
    `).run(rating, queryId);
    return info.changes > 0;
  }

  public recordEscalation(queryId: string): boolean {
    const info = this.db.prepare(`
      UPDATE queries SET escalated = 1 WHERE id = ?
    `).run(queryId);
    return info.changes > 0;
  }

  public getStats(): {
    totalQueries: number;
    deflectedCount: number;
    escalatedCount: number;
    deflectionRate: number;
    helpfulCount: number;
    unhelpfulCount: number;
  } {
    const totalRow = this.db.prepare(`SELECT COUNT(*) as count FROM queries`).get() as { count: number };
    const escalatedRow = this.db.prepare(`SELECT COUNT(*) as count FROM queries WHERE escalated = 1`).get() as { count: number };
    const helpfulRow = this.db.prepare(`SELECT COUNT(*) as count FROM queries WHERE rating = 'helpful'`).get() as { count: number };
    const unhelpfulRow = this.db.prepare(`SELECT COUNT(*) as count FROM queries WHERE rating = 'unhelpful'`).get() as { count: number };

    const totalQueries = totalRow.count;
    const escalatedCount = escalatedRow.count;
    const deflectedCount = totalQueries - escalatedCount;
    const deflectionRate = totalQueries > 0 ? Math.round((deflectedCount / totalQueries) * 100) : 100;

    return {
      totalQueries,
      deflectedCount,
      escalatedCount,
      deflectionRate,
      helpfulCount: helpfulRow.count,
      unhelpfulCount: unhelpfulRow.count,
    };
  }

  public close(): void {
    this.db.close();
  }
}

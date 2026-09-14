import fs from 'fs';
import path from 'path';
import { chunkDocument } from '../src/rag/chunker.js';
import { createEmbedder } from '../src/rag/embedder.js';
import { VectorStore } from '../src/rag/vectorStore.js';
import { logger } from '../src/utils/logger.js';

async function seedDocs() {
  logger.info('=============================================');
  logger.info('   DocuBot — Seeding Sample Documentation    ');
  logger.info('=============================================');

  const docsDir = path.join(process.cwd(), 'sample-docs');
  if (!fs.existsSync(docsDir)) {
    logger.error(`Docs directory not found at: ${docsDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(docsDir).filter((f) => f.endsWith('.md'));
  if (files.length === 0) {
    logger.warn('No markdown files found in sample-docs/');
    return;
  }

  const embedder = createEmbedder();
  const vectorStore = new VectorStore();

  for (const file of files) {
    const fullPath = path.join(docsDir, file);
    const content = fs.readFileSync(fullPath, 'utf-8');

    // Extract title from first heading or filename
    const firstLineMatch = content.match(/^#\s+(.+)$/m);
    const title = firstLineMatch ? firstLineMatch[1].trim() : file.replace('.md', '');
    const source = `sample-docs/${file}`;

    logger.info(`Parsing & chunking: "${title}" (${file})...`);
    const chunks = chunkDocument(content, title, source);

    logger.info(`Generating embeddings for ${chunks.length} chunks...`);
    const embeddings = await embedder.embedDocuments(chunks.map((c) => c.content));

    for (let i = 0; i < chunks.length; i++) {
      chunks[i].embedding = embeddings[i];
    }

    vectorStore.addChunks(chunks);
  }

  const docs = vectorStore.listDocuments();
  logger.success(`\n🎉 Seeding complete! Currently indexed in SQLite database:`);
  console.table(
    docs.map((d) => ({
      Title: d.title,
      Source: d.source,
      Chunks: d.chunk_count,
    }))
  );

  vectorStore.close();
}

seedDocs().catch((err) => {
  logger.error('Failed to seed docs:', err);
  process.exit(1);
});

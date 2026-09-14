import { createEmbedder } from '../src/rag/embedder.js';
import { VectorStore } from '../src/rag/vectorStore.js';
import { AnswerGenerator } from '../src/rag/generator.js';
import { logger } from '../src/utils/logger.js';

async function askCli() {
  const query = process.argv.slice(2).join(' ').trim();

  if (!query) {
    console.log('\nUsage: npm run ask "<your question here>"\n');
    console.log('Example: npm run ask "How do I install the CLI?"\n');
    process.exit(0);
  }

  const vectorStore = new VectorStore();
  const embedder = createEmbedder();
  const generator = new AnswerGenerator();

  logger.info(`🔍 Searching documentation for: "${query}"...`);

  const queryVector = await embedder.embedQuery(query);
  const searchResults = vectorStore.search(queryVector, 3);

  if (searchResults.length === 0) {
    logger.warn('No relevant documentation chunks found.');
    vectorStore.close();
    return;
  }

  const result = await generator.generateAnswer(query, searchResults);

  console.log('\n======================================================');
  console.log('🤖 DOCUBOT ANSWER:');
  console.log('======================================================');
  console.log(result.answer);
  console.log('\n======================================================');
  console.log('📚 SOURCES & CITATIONS:');
  console.log('======================================================');
  result.sources.forEach((s, idx) => {
    console.log(`[${idx + 1}] ${s.title} > ${s.section} (Match: ${Math.round(s.similarity * 100)}%)`);
    console.log(`    File: ${s.source}`);
  });
  console.log('======================================================\n');

  vectorStore.close();
}

askCli().catch((err) => {
  logger.error('Error querying DocuBot:', err);
  process.exit(1);
});

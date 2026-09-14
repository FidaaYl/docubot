import { createEmbedder } from '../src/rag/embedder.js';
import { VectorStore } from '../src/rag/vectorStore.js';
import { AnswerGenerator } from '../src/rag/generator.js';
import { logger } from '../src/utils/logger.js';

async function testRag() {
  logger.info('=============================================');
  logger.info('       DocuBot — RAG Engine Test Suite       ');
  logger.info('=============================================');

  const vectorStore = new VectorStore();
  const embedder = createEmbedder();
  const generator = new AnswerGenerator();

  const testQueries = [
    'How do I install CloudSphere globally?',
    'What should I do if port 8080 is already allocated?',
    'How do I reset my lost administrative password?',
    'How do I configure PostgreSQL connection pooling?',
    'Can CloudSphere bake a chocolate pizza on Mars?', // Unanswerable query to test hallucination prevention
  ];

  for (const query of testQueries) {
    console.log('\n------------------------------------------------------------');
    logger.info(`🔍 USER QUESTION: "${query}"`);

    // 1. Embed
    const queryVector = await embedder.embedQuery(query);

    // 2. Search
    const searchResults = vectorStore.search(queryVector, 2);
    logger.info(`Found ${searchResults.length} matching chunks (Top match: ${Math.round(searchResults[0]?.similarity * 100 || 0)}%)`);

    // 3. Generate
    const response = await generator.generateAnswer(query, searchResults);

    console.log('\n💬 BOT ANSWER:');
    console.log(response.answer);

    console.log('\n📚 SOURCES CONSULTED:');
    response.sources.forEach((s, idx) => {
      console.log(`  [${idx + 1}] ${s.title} > ${s.section} (Match: ${Math.round(s.similarity * 100)}%)`);
    });

    console.log(`\nCan Answer: ${response.canAnswer ? '✅ YES' : '❌ NO (Needs Escalation)'}`);
  }

  console.log('\n=============================================');
  logger.success('RAG Engine Test Suite Completed Successfully!');
  console.log('=============================================\n');

  vectorStore.close();
}

testRag().catch((err) => {
  logger.error('Error during RAG testing:', err);
  process.exit(1);
});

import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';

export interface IEmbedder {
  embedQuery(text: string): Promise<number[]>;
  embedDocuments(texts: string[]): Promise<number[][]>;
}

export class GeminiEmbedder implements IEmbedder {
  private client: GoogleGenerativeAI;
  private modelName: string;

  constructor(apiKey: string, modelName = 'text-embedding-004') {
    this.client = new GoogleGenerativeAI(apiKey);
    this.modelName = modelName;
  }

  async embedQuery(text: string): Promise<number[]> {
    const model = this.client.getGenerativeModel({ model: this.modelName });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    const model = this.client.getGenerativeModel({ model: this.modelName });
    const embeddings: number[][] = [];

    // Batch in chunks of 5 to respect rate limits
    for (let i = 0; i < texts.length; i += 5) {
      const batch = texts.slice(i, i + 5);
      const promises = batch.map(async (t) => {
        const res = await model.embedContent(t);
        return res.embedding.values;
      });
      const res = await Promise.all(promises);
      embeddings.push(...res);
    }
    return embeddings;
  }
}

/**
 * Fallback / Mock embedder that creates deterministic 128-dimensional
 * normalized vectors from text using term frequency and character hashing.
 * Useful for offline development and testing without API costs or keys.
 */
export class DeterministicEmbedder implements IEmbedder {
  private dim = 128;

  async embedQuery(text: string): Promise<number[]> {
    return this.createVector(text);
  }

  async embedDocuments(texts: string[]): Promise<number[][]> {
    return texts.map((t) => this.createVector(t));
  }

  private createVector(text: string): number[] {
    const vec = new Array(this.dim).fill(0);
    const words = text.toLowerCase().replace(/[^\w\s]/g, '').split(/\s+/).filter(Boolean);

    for (const word of words) {
      let hash = 0;
      for (let i = 0; i < word.length; i++) {
        hash = (hash * 31 + word.charCodeAt(i)) & 0xffffffff;
      }
      const idx = Math.abs(hash) % this.dim;
      vec[idx] += 1;
    }

    // L2 Normalize
    const magnitude = Math.sqrt(vec.reduce((sum, val) => sum + val * val, 0));
    if (magnitude === 0) return vec;
    return vec.map((v) => v / magnitude);
  }
}

export function createEmbedder(): IEmbedder {
  const isRealGeminiKey =
    config.GEMINI_API_KEY &&
    config.GEMINI_API_KEY.trim().length > 10 &&
    !config.GEMINI_API_KEY.includes('your_');

  if (isRealGeminiKey && config.AI_PROVIDER === 'gemini') {
    logger.info('Using Google Gemini Embeddings (text-embedding-004)');
    return new GeminiEmbedder(config.GEMINI_API_KEY, config.GEMINI_EMBEDDING_MODEL);
  }

  logger.warn('No valid GEMINI_API_KEY detected. Using Deterministic/Mock Embedder for testing.');
  return new DeterministicEmbedder();
}

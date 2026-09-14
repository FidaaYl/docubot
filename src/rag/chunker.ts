import { DocumentChunk } from '../types/index.js';
import crypto from 'crypto';

export interface ChunkOptions {
  maxChunkSize?: number;
  overlap?: number;
}

/**
 * Parses markdown or text into structured chunks while preserving
 * document title, section hierarchy, and source path.
 */
export function chunkDocument(
  content: string,
  docTitle: string,
  source: string,
  options: ChunkOptions = {}
): DocumentChunk[] {
  const maxChunkSize = options.maxChunkSize || 400; // rough word count
  const overlap = options.overlap || 50;

  const lines = content.split(/\r?\n/);
  const chunks: DocumentChunk[] = [];

  let currentSection = 'Introduction';
  let currentBuffer: string[] = [];

  const flushBuffer = () => {
    if (currentBuffer.length === 0) return;

    const text = currentBuffer.join('\n').trim();
    if (text.length > 20) {
      const words = text.split(/\s+/);
      if (words.length > maxChunkSize) {
        // Sub-chunk with overlap
        for (let i = 0; i < words.length; i += maxChunkSize - overlap) {
          const subText = words.slice(i, i + maxChunkSize).join(' ');
          const id = crypto.createHash('sha256').update(`${source}-${currentSection}-${i}`).digest('hex').substring(0, 16);
          chunks.push({
            id,
            docTitle,
            source,
            section: currentSection,
            content: subText,
            tokenCount: Math.ceil(subText.length / 4),
          });
        }
      } else {
        const id = crypto.createHash('sha256').update(`${source}-${currentSection}-${chunks.length}`).digest('hex').substring(0, 16);
        chunks.push({
          id,
          docTitle,
          source,
          section: currentSection,
          content: text,
          tokenCount: Math.ceil(text.length / 4),
        });
      }
    }
    currentBuffer = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushBuffer();
      currentSection = headingMatch[2].trim();
      currentBuffer.push(line);
    } else {
      currentBuffer.push(line);
      const currentWords = currentBuffer.join(' ').split(/\s+/).length;
      if (currentWords >= maxChunkSize) {
        flushBuffer();
      }
    }
  }

  flushBuffer();
  return chunks;
}

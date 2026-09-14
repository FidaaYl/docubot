export interface DocumentMeta {
  source: string;
  title: string;
  category?: string;
  createdAt: string;
}

export interface DocumentChunk {
  id: string;
  docTitle: string;
  source: string;
  section: string;
  content: string;
  embedding?: number[];
  tokenCount?: number;
}

export interface SearchResult {
  chunk: DocumentChunk;
  similarity: number;
}

export interface AnswerResponse {
  answer: string;
  sources: Array<{
    title: string;
    section: string;
    source: string;
    similarity: number;
  }>;
  confidence: number;
  canAnswer: boolean;
}

export interface QueryLog {
  id: string;
  userId: string;
  query: string;
  answer: string;
  sourcesJson: string;
  rating?: 'helpful' | 'unhelpful';
  escalated: boolean;
  createdAt: string;
}

import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from '../config.js';
import { SearchResult, AnswerResponse } from '../types/index.js';
import { logger } from '../utils/logger.js';

export class AnswerGenerator {
  private geminiClient: GoogleGenerativeAI | null = null;
  private chatModel: string;

  constructor() {
    this.chatModel = config.GEMINI_CHAT_MODEL;
    const isRealGeminiKey =
      config.GEMINI_API_KEY &&
      config.GEMINI_API_KEY.trim().length > 10 &&
      !config.GEMINI_API_KEY.includes('your_');

    if (isRealGeminiKey && config.AI_PROVIDER === 'gemini') {
      this.geminiClient = new GoogleGenerativeAI(config.GEMINI_API_KEY);
    }
  }

  /**
   * Generates a grounded, sourced answer based on retrieved documentation chunks.
   */
  async generateAnswer(query: string, searchResults: SearchResult[]): Promise<AnswerResponse> {
    if (searchResults.length === 0) {
      return {
        answer: "I couldn't find any relevant documentation to answer your question. Please click **Escalate to Staff** below so our team can help you!",
        sources: [],
        confidence: 0,
        canAnswer: false,
      };
    }

    const topSimilarity = searchResults[0].similarity;
    const sources = searchResults.map((r) => ({
      title: r.chunk.docTitle,
      section: r.chunk.section,
      source: r.chunk.source,
      similarity: Math.round(r.similarity * 100) / 100,
    }));

    // If we have Gemini configured, use it for rich synthesis
    if (this.geminiClient) {
      try {
        const model = this.geminiClient.getGenerativeModel({ model: this.chatModel });

        const contextText = searchResults
          .map((r, i) => `[Source ${i + 1}: ${r.chunk.docTitle} - ${r.chunk.section}]\n${r.chunk.content}`)
          .join('\n\n---\n\n');

        const prompt = `You are DocuBot, a helpful and precise technical support AI for this community.
Answer the user's question using ONLY the provided documentation excerpts.

RULES:
1. Be concise, direct, and conversational.
2. If the excerpts contain code, commands, or step-by-step instructions, format them in markdown code blocks.
3. Reference the relevant section name where appropriate.
4. If the provided excerpts do not contain enough information to answer the question, clearly state: "I couldn't find a complete answer in our official documentation. Please click **Escalate to Staff** below so a team member can assist you."
5. Do NOT invent facts, fake URLs, or commands not mentioned in the documentation.

USER QUESTION:
${query}

DOCUMENTATION EXCERPTS:
${contextText}

ANSWER:`;

        const response = await model.generateContent(prompt);
        const answerText = response.response.text().trim();

        return {
          answer: answerText,
          sources,
          confidence: topSimilarity,
          canAnswer: !answerText.toLowerCase().includes("couldn't find"),
        };
      } catch (err) {
        logger.error('Error generating answer with Gemini LLM, falling back to extractive summary', err);
      }
    }

    // Fallback offline extractive response
    const bestChunk = searchResults[0].chunk;
    const fallbackAnswer = `Based on **${bestChunk.docTitle}** (*${bestChunk.section}*):\n\n${bestChunk.content.substring(0, 500)}${bestChunk.content.length > 500 ? '...' : ''}\n\n*(Synthesized via local documentation match)*`;

    return {
      answer: fallbackAnswer,
      sources,
      confidence: topSimilarity,
      canAnswer: topSimilarity > 0.3,
    };
  }
}

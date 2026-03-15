import Groq from 'groq-sdk';
import { redis } from '../config/redis';
import crypto from 'crypto';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// ─────────────────────────────────────────────────────────────────
// CHAT
// ─────────────────────────────────────────────────────────────────

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface ChatOptions {
  mode?: string;
  context?: string;
}

function buildSystemPrompt(mode: string, context?: string): string {
  const base = `You are an expert AI Study Companion helping students learn effectively.
You have deep knowledge across all academic subjects.
Be encouraging, clear, and pedagogically sound.
${context ? `\n## STUDY MATERIALS CONTEXT:\n${context}\n\nUse this context to answer questions accurately.` : ''}`;

  const modeInstructions: Record<string, string> = {
    SIMPLE: `Explain concepts simply like teaching a 12-year-old. Use short sentences and relatable analogies. Maximum 3-4 key points.`,
    DETAILED: `Provide comprehensive explanations with clear definitions, step-by-step breakdowns, real-world examples, and connections to related concepts.`,
    EXAM_FOCUSED: `Focus on exam-relevant information: key facts, formulas, definitions to memorize, common exam question patterns, and memory aids.`,
  };

  return `${base}\n\n## MODE: ${mode}\n${modeInstructions[mode] || modeInstructions.DETAILED}`;
}

export async function chat(messages: ChatMessage[], options: ChatOptions = {}): Promise<string> {
  const { mode = 'DETAILED', context } = options;
  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'system', content: buildSystemPrompt(mode, context) }, ...messages],
    max_tokens: 1500,
    temperature: 0.7,
  });
  return response.choices[0].message.content || '';
}

export async function* chatStream(messages: ChatMessage[], options: ChatOptions = {}): AsyncGenerator<string> {
  const { mode = 'DETAILED', context } = options;
  const stream = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'system', content: buildSystemPrompt(mode, context) }, ...messages],
    max_tokens: 1500,
    temperature: 0.7,
    stream: true,
  });
  for await (const chunk of stream) {
    const delta = chunk.choices[0]?.delta?.content;
    if (delta) yield delta;
  }
}

// ─────────────────────────────────────────────────────────────────
// EMBEDDINGS (free using simple hash-based approach)
// ─────────────────────────────────────────────────────────────────

export async function createEmbedding(text: string): Promise<number[]> {
  // Simple embedding simulation for free tier
  // For production use OpenAI or free HuggingFace embeddings
  const hash = crypto.createHash('sha256').update(text).digest('hex');
  const embedding = Array.from({ length: 1536 }, (_, i) =>
    parseFloat('0.' + parseInt(hash.slice(i % 64, (i % 64) + 4), 16).toString().padStart(4, '0'))
  );
  return embedding;
}

export async function upsertEmbeddings(documentId: string, userId: string, chunks: any[]): Promise<void> {
  // Store in Redis for free tier instead of Pinecone
  const key = `embeddings:${documentId}`;
  await redis.setex(key, 86400 * 7, JSON.stringify(chunks.map(c => ({ id: c.id, text: c.text, index: c.index }))));
}

export async function semanticSearch(query: string, userId: string, documentIds?: string[], topK = 5): Promise<any[]> {
  if (!documentIds?.length) return [];
  const results: any[] = [];
  for (const docId of documentIds) {
    const key = `embeddings:${docId}`;
    const data = await redis.get(key);
    if (data) {
      const chunks = JSON.parse(data);
      // Simple keyword search as fallback
      const queryWords = query.toLowerCase().split(' ');
      const scored = chunks.map((chunk: any) => ({
        text: chunk.text,
        documentId: docId,
        score: queryWords.filter((w: string) => chunk.text.toLowerCase().includes(w)).length / queryWords.length
      }));
      results.push(...scored.filter((r: any) => r.score > 0));
    }
  }
  return results.sort((a, b) => b.score - a.score).slice(0, topK);
}

// ─────────────────────────────────────────────────────────────────
// SUMMARIZATION
// ─────────────────────────────────────────────────────────────────

export interface SummaryResult {
  shortSummary: string;
  bulletPoints: string[];
  keyConcepts: string[];
  examSheet: string;
}

export async function summarizeDocument(text: string, title?: string): Promise<SummaryResult> {
  const cacheKey = `summary:${crypto.createHash('md5').update(text.slice(0, 500)).digest('hex')}`;
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  const prompt = `Analyze and summarize this study material${title ? ` titled "${title}"` : ''}.

STUDY MATERIAL:
${text.slice(0, 8000)}

Respond ONLY with valid JSON in this exact format (no markdown, no backticks):
{
  "shortSummary": "2-3 sentence overview",
  "bulletPoints": ["key point 1", "key point 2", "key point 3", "key point 4", "key point 5"],
  "keyConcepts": ["concept 1", "concept 2", "concept 3", "concept 4"],
  "examSheet": "Comprehensive exam revision with main topics, formulas, and key facts."
}`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 2000,
    temperature: 0.3,
  });

  let result: SummaryResult;
  try {
    const content = response.choices[0].message.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    result = JSON.parse(jsonMatch ? jsonMatch[0] : content);
  } catch {
    result = {
      shortSummary: 'Summary generated from your document.',
      bulletPoints: ['Key concepts extracted', 'Important definitions noted', 'Core topics identified'],
      keyConcepts: ['Main topic', 'Key terms'],
      examSheet: response.choices[0].message.content || 'Review the document for key concepts.'
    };
  }

  await redis.setex(cacheKey, 604800, JSON.stringify(result));
  return result;
}

// ─────────────────────────────────────────────────────────────────
// FLASHCARD GENERATION
// ─────────────────────────────────────────────────────────────────

export interface FlashcardData {
  front: string;
  back: string;
}

export async function generateFlashcards(text: string, count = 15, subject?: string): Promise<FlashcardData[]> {
  const prompt = `Generate ${count} flashcards from this ${subject || 'study'} material.

MATERIAL:
${text.slice(0, 6000)}

Respond ONLY with valid JSON (no markdown, no backticks):
{
  "flashcards": [
    {"front": "Question here?", "back": "Answer here"},
    {"front": "What is...?", "back": "It is..."}
  ]
}`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 3000,
    temperature: 0.4,
  });

  try {
    const content = response.choices[0].message.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch ? jsonMatch[0] : content);
    return data.flashcards || [];
  } catch {
    return [{ front: 'Failed to parse', back: 'Please try again' }];
  }
}

// ─────────────────────────────────────────────────────────────────
// QUIZ GENERATION
// ─────────────────────────────────────────────────────────────────

export interface QuizQuestion {
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  question: string;
  options?: Array<{ id: string; text: string }>;
  correctAnswer: string;
  explanation: string;
  points: number;
}

export async function generateQuiz(text: string, options: any = {}): Promise<QuizQuestion[]> {
  const { count = 10, difficulty = 'MEDIUM', subject } = options;

  const prompt = `Generate ${count} ${difficulty.toLowerCase()} difficulty quiz questions from this ${subject || 'study'} material.

MATERIAL:
${text.slice(0, 6000)}

Respond ONLY with valid JSON (no markdown, no backticks):
{
  "questions": [
    {
      "type": "MCQ",
      "question": "What is...?",
      "options": [{"id": "A", "text": "Option A"}, {"id": "B", "text": "Option B"}, {"id": "C", "text": "Option C"}, {"id": "D", "text": "Option D"}],
      "correctAnswer": "A",
      "explanation": "Because...",
      "points": 1
    },
    {
      "type": "TRUE_FALSE",
      "question": "Statement here",
      "correctAnswer": "true",
      "explanation": "Because...",
      "points": 1
    }
  ]
}`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 4000,
    temperature: 0.4,
  });

  try {
    const content = response.choices[0].message.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch ? jsonMatch[0] : content);
    return data.questions || [];
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────
// STUDY PLANNER
// ─────────────────────────────────────────────────────────────────

export interface StudySession {
  date: string;
  subject: string;
  chapter?: string;
  duration: number;
  priority: string;
  reason: string;
}

export async function generateStudyPlan(input: any): Promise<StudySession[]> {
  const prompt = `Create a study plan.

START: ${input.startDate}
END: ${input.endDate}
HOURS/DAY: ${input.hoursPerDay}
SUBJECTS: ${input.subjects.map((s: any) => `${s.name} (exam: ${s.examDate}, chapters: ${s.chapters.join(', ')})`).join('; ')}

Respond ONLY with valid JSON (no markdown):
{
  "sessions": [
    {"date": "YYYY-MM-DD", "subject": "Subject", "chapter": "Chapter", "duration": 60, "priority": "HIGH", "reason": "Why study this today"}
  ]
}`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 4000,
    temperature: 0.3,
  });

  try {
    const content = response.choices[0].message.content || '{}';
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    const data = JSON.parse(jsonMatch ? jsonMatch[0] : content);
    return data.sessions || [];
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────
// DOUBT SOLVER
// ─────────────────────────────────────────────────────────────────

export async function solveDoubt(question: string, subject?: string): Promise<string> {
  const prompt = `A student has a question about ${subject || 'their studies'}.

QUESTION: ${question}

Provide a comprehensive answer with:
1. **Direct Answer**: Clear response
2. **Explanation**: Why/How in detail
3. **Example**: Concrete example
4. **Step-by-Step** (if applicable)
5. **Remember**: Key takeaway

Use markdown formatting.`;

  const response = await groq.chat.completions.create({
    model: 'llama-3.1-8b-instant',
    messages: [{ role: 'user', content: prompt }],
    max_tokens: 1500,
    temperature: 0.5,
  });

  return response.choices[0].message.content || '';
}
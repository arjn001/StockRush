const { OpenAIEmbeddings, ChatOpenAI } = require('@langchain/openai');

const logger = require('../config/logger');
const { LEARNING_LESSONS, KEY_ARTICLES } = require('../data/learningData');

// Singleton — embeddings are computed once on first question, reused after.
let embeddedDocs = null;

function cosineSimilarity(a, b) {
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  return dot / (magA * magB);
}

function buildDocuments() {
  const lessonDocs = LEARNING_LESSONS.map((lesson) => ({
    content: [
      `Title: ${lesson.title}`,
      `Topic: ${lesson.topic}`,
      `Description: ${lesson.description}`,
      ...lesson.sections.map((s) => `${s.label}: ${s.body}`),
    ].join('\n'),
    metadata: { id: lesson.id, title: lesson.title, topic: lesson.topic, type: 'lesson' },
  }));

  const articleDocs = KEY_ARTICLES.map((article) => ({
    content: [
      `Title: ${article.title}`,
      `Topic: ${article.topic}`,
      `Summary: ${article.summary}`,
    ].join('\n'),
    metadata: { id: article.id, title: article.title, topic: article.topic, type: 'article' },
  }));

  return [...lessonDocs, ...articleDocs];
}

async function initEmbeddings() {
  if (embeddedDocs) return embeddedDocs;

  const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'text-embedding-3-small',
  });

  const docs = buildDocuments();
  const vectors = await embeddings.embedDocuments(docs.map((d) => d.content));

  embeddedDocs = docs.map((doc, i) => ({ ...doc, embedding: vectors[i] }));
  logger.info(`RAG vector store ready — ${embeddedDocs.length} documents embedded`);

  return embeddedDocs;
}

function findSimilar(queryEmbedding, docs, topK = 3) {
  return docs
    .map((doc) => ({ ...doc, score: cosineSimilarity(queryEmbedding, doc.embedding) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}

async function askQuestion(query) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'text-embedding-3-small',
  });

  const docs = await initEmbeddings();
  const queryEmbedding = await embeddings.embedQuery(query);
  const relevantDocs = findSimilar(queryEmbedding, docs, 3);

  const context = relevantDocs.map((doc) => doc.content).join('\n\n---\n\n');

  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4o-mini',
    temperature: 0.3,
  });

  const systemPrompt = `You are a friendly trading education assistant for StockRush, a paper trading simulator for beginners.
Answer the user's question using only the learning material below. Keep answers concise (2–4 sentences), beginner-friendly, and focused on investing and trading.
If the question is unrelated to investing, trading, or the stock market, politely redirect the user back to those topics.

Learning Material:
${context}`;

  const response = await llm.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: query },
  ]);

  const sources = relevantDocs.map((doc) => ({
    title: doc.metadata.title,
    topic: doc.metadata.topic,
    type: doc.metadata.type,
  }));

  return { answer: response.content, sources };
}

module.exports = { askQuestion };

const { MemoryVectorStore } = require('langchain/vectorstores/memory');
const { OpenAIEmbeddings, ChatOpenAI } = require('@langchain/openai');
const { Document } = require('@langchain/core/documents');

const logger = require('../config/logger');
const { LEARNING_LESSONS, KEY_ARTICLES } = require('../data/learningData');

// Singleton — built once on first question, reused for all subsequent requests.
let vectorStore = null;

function buildDocuments() {
  const lessonDocs = LEARNING_LESSONS.map((lesson) => {
    const content = [
      `Title: ${lesson.title}`,
      `Topic: ${lesson.topic}`,
      `Description: ${lesson.description}`,
      ...lesson.sections.map((s) => `${s.label}: ${s.body}`),
    ].join('\n');

    return new Document({
      pageContent: content,
      metadata: { id: lesson.id, title: lesson.title, topic: lesson.topic, type: 'lesson' },
    });
  });

  const articleDocs = KEY_ARTICLES.map((article) => {
    const content = [
      `Title: ${article.title}`,
      `Topic: ${article.topic}`,
      `Summary: ${article.summary}`,
    ].join('\n');

    return new Document({
      pageContent: content,
      metadata: { id: article.id, title: article.title, topic: article.topic, type: 'article' },
    });
  });

  return [...lessonDocs, ...articleDocs];
}

async function initVectorStore() {
  if (vectorStore) return vectorStore;

  const embeddings = new OpenAIEmbeddings({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'text-embedding-3-small',
  });

  const docs = buildDocuments();
  vectorStore = await MemoryVectorStore.fromDocuments(docs, embeddings);
  logger.info(`RAG vector store ready — ${docs.length} documents embedded`);

  return vectorStore;
}

async function askQuestion(query) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  const store = await initVectorStore();

  // Find the 3 most relevant lessons/articles for this query
  const relevantDocs = await store.similaritySearch(query, 3);

  const context = relevantDocs
    .map((doc) => doc.pageContent)
    .join('\n\n---\n\n');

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

const { OpenAIEmbeddings } = require('langchain/embeddings/openai');
const { PineconeStore } = require('langchain/vectorstores/pinecone');
const { Pinecone } = require('@pinecone-database/pinecone');
const { RetrievalQAChain } = require('langchain/chains');
const { OpenAI } = require('langchain/llms/openai');

let vectorStore = null;

/**
 * Initialize Pinecone vector store with learning content
 */
async function initializeRAG() {
  try {
    console.log('Initializing RAG pipeline...');

    // Initialize Pinecone client
    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
      environment: process.env.PINECONE_ENVIRONMENT,
    });

    // Get Pinecone index
    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

    // Initialize OpenAI embeddings
    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
    });

    // Create vector store
    vectorStore = await PineconeStore.fromExistingIndex(embeddings, {
      pineconeIndex: index,
    });

    console.log(' RAG pipeline initialized successfully!');
    return vectorStore;
  } catch (error) {
    console.error(' Error initializing RAG:', error);
    throw error;
  }
}

/**
 * Load learning content into vector store
 */
async function loadLearningContent(documents) {
  try {
    if (!vectorStore) {
      throw new Error('Vector store not initialized');
    }

    console.log(`📚 Loading ${documents.length} documents into vector store...`);

    const embeddings = new OpenAIEmbeddings({
      openAIApiKey: process.env.OPENAI_API_KEY,
    });

    const pinecone = new Pinecone({
      apiKey: process.env.PINECONE_API_KEY,
      environment: process.env.PINECONE_ENVIRONMENT,
    });

    const index = pinecone.Index(process.env.PINECONE_INDEX_NAME);

    // Add documents to vector store
    await PineconeStore.fromDocuments(documents, embeddings, {
      pineconeIndex: index,
      namespace: 'learning-content',
    });

    console.log(' Documents loaded successfully!');
  } catch (error) {
    console.error(' Error loading documents:', error);
    throw error;
  }
}

/**
 * Query RAG pipeline for answers
 */
async function queryRAG(question) {
  try {
    if (!vectorStore) {
      throw new Error('Vector store not initialized');
    }

    const llm = new OpenAI({
      openAIApiKey: process.env.OPENAI_API_KEY,
      temperature: 0.7,
      modelName: 'gpt-3.5-turbo',
    });

    // Create QA chain
    const chain = RetrievalQAChain.fromLLM(llm, vectorStore.asRetriever(), {
      returnSourceDocuments: true,
    });

    const response = await chain.call({ query: question });

    return {
      answer: response.text,
      sources: response.source_documents.map((doc) => ({
        content: doc.pageContent,
        metadata: doc.metadata,
      })),
    };
  } catch (error) {
    console.error('Error querying RAG:', error);
    throw error;
  }
}

module.exports = {
  initializeRAG,
  loadLearningContent,
  queryRAG,
};
require('dotenv').config();
const { initializeRAG, loadLearningContent } = require('../services/ragService');
const { documents } = require('../data/learningContent');

async function main() {
  try {
    console.log('🚀 Starting RAG initialization...\n');

    // Step 1: Initialize RAG
    await initializeRAG();

    // Step 2: Load documents
    await loadLearningContent(documents);

    console.log('\n RAG pipeline ready!');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

main();
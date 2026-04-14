const axios = require('axios');
const crypto = require('crypto');

const NEWS_API_KEY = process.env.NEWS_API_KEY;
const NEWS_API_URL = 'https://newsapi.org/v2/everything';
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 2000;

/**
 * Exponential backoff retry logic
 * Retries with increasing delays: 2s, 4s, 8s
 */
async function retryWithBackoff(fn, retries = MAX_RETRIES) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt === retries) throw error;
      
      const delayMs = RETRY_DELAY_MS * Math.pow(2, attempt);
      console.warn(`⚠️ Attempt ${attempt + 1} failed, retrying in ${delayMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}

/**
 * Generate a hash for duplicate detection based on article title
 */
function generateArticleHash(title) {
  return crypto.createHash('md5').update(title).digest('hex');
}

/**
 * Extract ticker symbols from text
 * Matches patterns like $AAPL, AAPL, etc.
 */
function extractTickerSymbols(text) {
  const tickerRegex = /\$?([A-Z]{1,5})(?:\s|$|[.,;:!?])/g;
  const symbols = new Set();
  let match;

  while ((match = tickerRegex.exec(text)) !== null) {
    const symbol = match[1];
    if (!['THE', 'AND', 'FOR', 'ARE', 'BUT', 'NOT', 'YOU', 'ALL', 'CAN', 'HER', 'WAS', 'ONE', 'OUR', 'OUT', 'DAY'].includes(symbol)) {
      symbols.add(symbol);
    }
  }

  return Array.from(symbols);
}

module.exports = {
  retryWithBackoff,
  generateArticleHash,
  extractTickerSymbols,
};
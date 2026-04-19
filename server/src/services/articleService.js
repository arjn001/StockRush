const logger = require('../config/logger');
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
      logger.warn({ attempt: attempt + 1, delayMs }, 'Retry attempt');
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

const redis = require('redis');

const redisClient = redis.createClient({
  url: process.env.REDIS_URL,
});

redisClient.connect().catch((err) => logger.error({ error: err.message }, 'Redis connection error'));

const ARTICLE_CACHE_KEY = 'articles:processed';
const ARTICLE_HASH_KEY = 'articles:hashes';

/**
 * Check if article already exists (duplicate detection)
 */
async function isDuplicate(articleHash) {
  try {
    const exists = await redisClient.sIsMember(ARTICLE_HASH_KEY, articleHash);
    return exists;
  } catch (error) {
    logger.error({ error: error.message }, 'Error checking duplicate');
    return false;
  }
}

/**
 * Store article in Redis cache with 30-day expiration
 */
async function storeArticle(article) {
  try {
    const articleHash = generateArticleHash(article.title);

    // Check for duplicates
    if (await isDuplicate(articleHash)) {
      return { stored: false, reason: 'duplicate' };
    }

    // Extract ticker symbols
    const symbols = extractTickerSymbols(`${article.title} ${article.description || ''}`);

    // Prepare article data
    const processedArticle = {
      title: article.title,
      description: article.description,
      content: article.content,
      source: article.source.name,
      url: article.url,
      imageUrl: article.urlToImage,
      publishedAt: article.publishedAt,
      author: article.author,
      symbols: symbols,
      hash: articleHash,
      storedAt: new Date().toISOString(),
    };

    // Store in Redis with TTL (30 days = 2,592,000 seconds)
    const key = `article:${articleHash}`;
    await redisClient.setEx(key, 2592000, JSON.stringify(processedArticle));

    // Add hash to deduplication set
    await redisClient.sAdd(ARTICLE_HASH_KEY, articleHash);

    // Add to articles list (keep last 1000)
    await redisClient.lPush(ARTICLE_CACHE_KEY, key);
    await redisClient.lTrim(ARTICLE_CACHE_KEY, 0, 999);

    return { stored: true, article: processedArticle };
  } catch (error) {
    logger.error({ error: error.message }, 'Error storing article');
    return { stored: false, reason: 'storage_error', error: error.message };
  }
}

/**
 * Fetch articles from NewsAPI with retry logic
 */
async function fetchArticlesFromNewsAPI() {
    return retryWithBackoff(async () => {
      const response = await axios.get(NEWS_API_URL, {
        params: {
          q: 'stocks crypto markets finance',
          sortBy: 'publishedAt',
          language: 'en',
          apiKey: NEWS_API_KEY,
          pageSize: 100,
        },
        timeout: 10000,
      });
  
      if (!response.data.articles) {
        throw new Error('No articles in response');
      }
  
      return response.data.articles;
    });
  }
/**
 * Main function: Fetch and process articles
 * Called by the scheduled job
 */
async function fetchAndStoreArticles() {
    const stats = {
      fetched: 0,
      stored: 0,
      duplicates: 0,
      errors: 0,
    };
  
    try {
      if (!NEWS_API_KEY) {
        throw new Error('NEWS_API_KEY not configured');
      }
  
      // Fetch articles with retry
      const articles = await fetchArticlesFromNewsAPI();
      stats.fetched = articles.length;
  
      logger.info({ count: articles.length }, 'Fetched articles from NewsAPI');
  
      // Process each article
      for (const article of articles) {
        const result = await storeArticle(article);
        
        if (result.stored) {
          stats.stored++;
        } else if (result.reason === 'duplicate') {
          stats.duplicates++;
        } else {
          stats.errors++;
        }
      }
  
      return stats;
    } catch (error) {
      logger.error({ error: error.message }, 'Fatal error in fetchAndStoreArticles');
      throw error;
    }
  }
  
  module.exports = {
    retryWithBackoff,
    generateArticleHash,
    extractTickerSymbols,
    isDuplicate,
    storeArticle,
    fetchArticlesFromNewsAPI,
    fetchAndStoreArticles,
  };

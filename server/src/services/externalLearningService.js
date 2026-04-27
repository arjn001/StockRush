const logger = require('../config/logger');
const axios = require('axios');
const db = require('../config/db');
const yahooFinance = require('./yahooFinanceAdapter');

const NEWS_API_BASE_URL = 'https://newsapi.org/v2/everything';
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const TRUSTED_SOURCE_IDS = [
  'associated-press',
  'the-wall-street-journal',
  'business-insider',
  'fortune',
  'financial-post',
];
const MAX_ARTICLES_PER_CATEGORY = 3;
const MAX_CATEGORIES_SHOWN = 5;
const EXCLUDED_TICKER_TOKENS = new Set([
  'A',
  'AI',
  'ALL',
  'AM',
  'CEO',
  'CFO',
  'EPS',
  'ETF',
  'GDP',
  'IPO',
  'SEC',
  'USD',
  'US',
]);
const ETF_SYMBOLS = new Set(['DIA', 'IWM', 'QQQ', 'SPY', 'VTI', 'VOO']);
const CRYPTO_SYMBOL_PATTERN = /^[A-Z]{2,6}-USD$/;

const CRYPTO_ALIASES = [
  ['bitcoin', { symbol: 'BTC-USD', assetType: 'crypto' }],
  ['btc', { symbol: 'BTC-USD', assetType: 'crypto' }],
  ['ethereum', { symbol: 'ETH-USD', assetType: 'crypto' }],
  ['ether', { symbol: 'ETH-USD', assetType: 'crypto' }],
  ['eth', { symbol: 'ETH-USD', assetType: 'crypto' }],
  ['solana', { symbol: 'SOL-USD', assetType: 'crypto' }],
  ['sol', { symbol: 'SOL-USD', assetType: 'crypto' }],
  ['xrp', { symbol: 'XRP-USD', assetType: 'crypto' }],
  ['ripple', { symbol: 'XRP-USD', assetType: 'crypto' }],
  ['dogecoin', { symbol: 'DOGE-USD', assetType: 'crypto' }],
  ['doge', { symbol: 'DOGE-USD', assetType: 'crypto' }],
  ['cardano', { symbol: 'ADA-USD', assetType: 'crypto' }],
  ['ada', { symbol: 'ADA-USD', assetType: 'crypto' }],
];

const FUND_ALIASES = [
  ['s&p 500', { symbol: 'SPY', assetType: 'etf' }],
  ['sp 500', { symbol: 'SPY', assetType: 'etf' }],
  ['nasdaq-100', { symbol: 'QQQ', assetType: 'etf' }],
  ['nasdaq 100', { symbol: 'QQQ', assetType: 'etf' }],
  ['dow jones', { symbol: 'DIA', assetType: 'etf' }],
  ['russell 2000', { symbol: 'IWM', assetType: 'etf' }],
  ['total stock market', { symbol: 'VTI', assetType: 'etf' }],
  ['vanguard total stock market', { symbol: 'VTI', assetType: 'etf' }],
  ['vanguard s&p 500', { symbol: 'VOO', assetType: 'etf' }],
  ['index fund', { symbol: 'SPY', assetType: 'etf' }],
];

const COMPANY_ALIASES = [
  ['alphabet', { symbol: 'GOOGL', assetType: 'stock' }],
  ['amazon', { symbol: 'AMZN', assetType: 'stock' }],
  ['apple', { symbol: 'AAPL', assetType: 'stock' }],
  ['berkshire hathaway', { symbol: 'BRK-B', assetType: 'stock' }],
  ['blackrock', { symbol: 'BLK', assetType: 'stock' }],
  ['coinbase', { symbol: 'COIN', assetType: 'stock' }],
  ['google', { symbol: 'GOOGL', assetType: 'stock' }],
  ['meta', { symbol: 'META', assetType: 'stock' }],
  ['microsoft', { symbol: 'MSFT', assetType: 'stock' }],
  ['netflix', { symbol: 'NFLX', assetType: 'stock' }],
  ['nvidia', { symbol: 'NVDA', assetType: 'stock' }],
  ['palantir', { symbol: 'PLTR', assetType: 'stock' }],
  ['shopify', { symbol: 'SHOP', assetType: 'stock' }],
  ['tesla', { symbol: 'TSLA', assetType: 'stock' }],
  ['uber', { symbol: 'UBER', assetType: 'stock' }],
];

const RESOURCE_QUERIES = [
  {
    id: 'investing',
    query: 'investing stocks "stock market"',
    fallbackTicker: 'SPY',
    objective: 'Investing',
  },
  {
    id: 'world-markets',
    query: '"global markets" economy trade tariffs',
    fallbackTicker: 'VTI',
    objective: 'World Markets',
  },
  {
    id: 'crypto',
    query: 'bitcoin ethereum crypto blockchain',
    fallbackTicker: 'BTC-USD',
    objective: 'Crypto',
  },
  {
    id: 'tech-innovation',
    query: '"artificial intelligence" fintech "tech stocks"',
    fallbackTicker: 'QQQ',
    objective: 'Tech & Innovation',
  },
  {
    id: 'personal-finance',
    query: '"personal finance" budgeting saving investing',
    fallbackTicker: 'VOO',
    objective: 'Personal Finance',
  },
  {
    id: 'earnings',
    query: 'earnings revenue "quarterly results"',
    fallbackTicker: 'SPY',
    objective: 'Earnings & Reports',
  },
  {
    id: 'real-estate',
    query: '"real estate" housing mortgage',
    fallbackTicker: 'VNQ',
    objective: 'Real Estate',
  },
  {
    id: 'energy-climate',
    query: '"clean energy" "electric vehicles" oil solar',
    fallbackTicker: 'ICLN',
    objective: 'Energy & Climate',
  },
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getArticleSearchText(article) {
  return [article?.title, article?.description, article?.content, article?.url]
    .filter(Boolean)
    .join(' ');
}

function classifyTickerSymbol(symbol) {
  if (CRYPTO_SYMBOL_PATTERN.test(symbol)) {
    return 'crypto';
  }
  if (ETF_SYMBOLS.has(symbol)) {
    return 'etf';
  }
  return 'stock';
}

function findAliasMatch(text, aliases) {
  const normalizedText = text.toLowerCase();

  for (const [phrase, resolution] of aliases) {
    const pattern = new RegExp(`\\b${escapeRegExp(phrase)}\\b`, 'i');
    if (pattern.test(normalizedText)) {
      return {
        ...resolution,
        matchedOn: phrase,
        resolutionSource: 'alias',
      };
    }
  }

  return null;
}

function findExplicitTicker(text) {
  const matches = text.match(/\$[A-Z]{1,5}(?:-[A-Z]{1,5})?/g) || [];

  for (const match of matches) {
    const normalizedSymbol = match.replace(/^\$/, '').trim();
    if (!normalizedSymbol || EXCLUDED_TICKER_TOKENS.has(normalizedSymbol)) {
      continue;
    }

    return {
      symbol: normalizedSymbol,
      assetType: classifyTickerSymbol(normalizedSymbol),
      matchedOn: match,
      resolutionSource: 'ticker-pattern',
    };
  }

  return null;
}

function resolveArticleAsset(article, fallbackTicker) {
  const text = getArticleSearchText(article);
  if (!text) {
    return {
      symbol: fallbackTicker,
      assetType: classifyTickerSymbol(fallbackTicker),
      matchedOn: fallbackTicker,
      resolutionSource: 'fallback',
    };
  }

  return (
    findAliasMatch(text, CRYPTO_ALIASES) ||
    findAliasMatch(text, FUND_ALIASES) ||
    findExplicitTicker(text) ||
    findAliasMatch(text, COMPANY_ALIASES) || {
      symbol: fallbackTicker,
      assetType: classifyTickerSymbol(fallbackTicker),
      matchedOn: fallbackTicker,
      resolutionSource: 'fallback',
    }
  );
}

function formatMarketContext(marketContext, resolution) {
  if (!marketContext) {
    return null;
  }

  return {
    symbol: marketContext.symbol,
    name: marketContext.name,
    price: marketContext.price,
    change_24h: marketContext.change_24h,
    market_type: resolution.assetType,
    resolutionSource: resolution.resolutionSource,
    matchedOn: resolution.matchedOn,
  };
}

const PENDING_MODERATION = Object.freeze({
  status: 'pending',
  reviewedBy: null,
  reviewedAt: null,
});

async function getModerationState(_resourceId, articleUrl) {
  if (!articleUrl) {
    return null;
  }

  const result = await db.query(
    'SELECT status, reviewed_by, reviewed_at FROM external_resource_moderation WHERE article_url = $1',
    [articleUrl]
  );
  const row = result.rows[0];
  if (!row) {
    return { ...PENDING_MODERATION };
  }

  return {
    status: row.status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at instanceof Date ? row.reviewed_at.toISOString() : row.reviewed_at,
  };
}

async function setModerationState(_resourceId, articleUrl, status, reviewedBy) {
  const result = await db.query(
    `INSERT INTO external_resource_moderation (article_url, status, reviewed_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (article_url)
     DO UPDATE SET status = EXCLUDED.status,
                   reviewed_by = EXCLUDED.reviewed_by,
                   reviewed_at = NOW()
     RETURNING status, reviewed_by, reviewed_at`,
    [articleUrl, status, reviewedBy]
  );
  const row = result.rows[0];

  return {
    status: row.status,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at instanceof Date ? row.reviewed_at.toISOString() : row.reviewed_at,
  };
}

function buildFocusQuery(focus) {
  const normalizedFocus = focus.trim();
  const quotedFocus = `"${normalizedFocus.replace(/"/g, '')}"`;
  const tickerMatch = normalizedFocus.match(/^\$?([A-Z]{1,5}(?:-[A-Z]{1,5})?)$/);

  if (tickerMatch) {
    return `${quotedFocus} stocks market investing`;
  }

  return `${quotedFocus} stocks market investing`;
}

function buildResourceQueries(focus) {
  const normalizedFocus = focus.trim();
  if (!normalizedFocus) {
    return RESOURCE_QUERIES;
  }

  const resolvedFocus = resolveArticleAsset({ title: normalizedFocus }, 'SPY');

  return [
    {
      id: `custom-focus-${normalizedFocus.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'query'}`,
      query: buildFocusQuery(normalizedFocus),
      fallbackTicker: resolvedFocus.symbol,
      objective: `Focus: ${normalizedFocus}`,
    },
  ];
}

async function fetchExternalResources(focus = '') {
  if (!NEWS_API_KEY) {
    throw new Error('NEWS_API_KEY is not configured');
  }

  const resourceGroups = await Promise.all(
    buildResourceQueries(focus).map(async (resource) => {
      try {
        const articleResponse = await axios.get(NEWS_API_BASE_URL, {
          params: {
            q: resource.query,
            sources: TRUSTED_SOURCE_IDS.join(','),
            language: 'en',
            sortBy: 'publishedAt',
            pageSize: 10,
            apiKey: NEWS_API_KEY,
          },
        });

        const seenSources = new Set();
        const articles = (articleResponse.data?.articles || [])
          .filter((candidate) => Boolean(candidate?.title && candidate?.url))
          .filter((candidate) => {
            const name = candidate.source?.name ?? candidate.url;
            if (seenSources.has(name)) return false;
            seenSources.add(name);
            return true;
          })
          .slice(0, MAX_ARTICLES_PER_CATEGORY);

        if (articles.length === 0) {
          return [
            {
            id: resource.id,
            queryCategory: resource.objective,
            objective: resource.objective,
            status: 'empty',
            reason: 'No matching articles found for current query and source selection.',
            title: null,
            summary: null,
            imageUrl: null,
            articleUrl: null,
            source: null,
            publishedAt: null,
            relatedMarket: null,
            moderation: await getModerationState(resource.id, null),
            },
          ];
        }

        return Promise.all(
          articles.map(async (article, index) => {
            const resolvedAsset = resolveArticleAsset(article, resource.fallbackTicker);
            let marketContext = null;

            try {
              marketContext = await yahooFinance.fetchStockPrice(resolvedAsset.symbol);
            } catch (marketError) {
              logger.error({ resourceId: resource.id, error: error.message }, 'External learning resource error');
            }

            if (!marketContext && resolvedAsset.symbol !== resource.fallbackTicker) {
              const fallbackResolution = {
                symbol: resource.fallbackTicker,
                assetType: classifyTickerSymbol(resource.fallbackTicker),
                matchedOn: resource.fallbackTicker,
                resolutionSource: 'fallback',
              };

              try {
                marketContext = await yahooFinance.fetchStockPrice(resource.fallbackTicker);
                resolvedAsset.symbol = fallbackResolution.symbol;
                resolvedAsset.assetType = fallbackResolution.assetType;
                resolvedAsset.matchedOn = fallbackResolution.matchedOn;
                resolvedAsset.resolutionSource = fallbackResolution.resolutionSource;
              } catch (fallbackError) {
                logger.error({ resourceId: resource.id, error: error.message }, 'Failed to fetch external learning resource');
              }
            }

            return {
              id: `${resource.id}-${index + 1}`,
              queryCategory: resource.objective,
              objective: resource.objective,
              status: 'ok',
              reason: null,
              title: article.title,
              summary: article.content || article.description || 'No article summary available.',
              imageUrl: article.urlToImage || null,
              articleUrl: article.url,
              source: article.source?.name || 'NewsAPI',
              publishedAt: article.publishedAt || null,
              relatedMarket: formatMarketContext(marketContext, resolvedAsset),
              moderation: await getModerationState(resource.id, article.url),
            };
          })
        );
      } catch (error) {
        logger.error({ resourceId: resource.id, error: error.message }, 'External learning resource error');
        return [
          {
          id: resource.id,
          queryCategory: resource.objective,
          objective: resource.objective,
          status: 'error',
          reason: error.response?.data?.message || error.message || 'Failed to fetch article feed.',
          title: null,
          summary: null,
          imageUrl: null,
          articleUrl: null,
          source: null,
          publishedAt: null,
          relatedMarket: null,
          moderation: await getModerationState(resource.id, null),
          },
        ];
      }
    })
  );

  // Rank categories by article count, keep the top ones
  const rankedGroups = resourceGroups
    .map((articles) => ({
      articles,
      okCount: articles.filter((a) => a.status === 'ok').length,
    }))
    .sort((a, b) => b.okCount - a.okCount)
    .slice(0, MAX_CATEGORIES_SHOWN)
    .map((entry) => entry.articles);

  const seenSources = new Set();
  const seenUrls = new Set();
  return rankedGroups.flat().filter((resource) => {
    if (!resource.articleUrl || resource.status !== 'ok') return true;
    if (seenUrls.has(resource.articleUrl)) return false;
    if (seenSources.has(resource.source)) return false;
    seenUrls.add(resource.articleUrl);
    seenSources.add(resource.source);
    return true;
  });
}

module.exports = {
  fetchExternalResources,
  setModerationState,
};

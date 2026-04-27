const { ChatOpenAI } = require('@langchain/openai');
const { getHoldings, getSummary } = require('./portfolioService');
const { getIndicators } = require('./technicalAnalysisService');
const { fetchStockPrice } = require('./yahooFinanceAdapter');
const logger = require('../config/logger');

// Popular stocks to check as potential buys even if not in the user's portfolio
const WATCHLIST_CANDIDATES = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'TSLA', 'META', 'JPM'];

async function buildStockContext(symbol, holding = null) {
  try {
    const [indicators, quote] = await Promise.all([
      getIndicators(symbol),
      fetchStockPrice(symbol),
    ]);

    const currentPrice = quote?.price ?? indicators.currentPrice;
    const context = {
      symbol,
      currentPrice,
      indicators: {
        rsi: indicators.rsi14,
        sma20: indicators.sma20,
        macd: indicators.macd,
        bollingerBands: indicators.bollingerBands,
      },
    };

    if (holding) {
      const costBasis = parseFloat(holding.avg_buy_price) * parseFloat(holding.quantity);
      const currentValue = currentPrice * parseFloat(holding.quantity);
      context.holding = {
        quantity: parseFloat(holding.quantity),
        avgBuyPrice: parseFloat(holding.avg_buy_price),
        costBasis: parseFloat(costBasis.toFixed(2)),
        currentValue: parseFloat(currentValue.toFixed(2)),
        pnl: parseFloat((currentValue - costBasis).toFixed(2)),
        pnlPercent: parseFloat((((currentValue - costBasis) / costBasis) * 100).toFixed(2)),
      };
    }

    return context;
  } catch (err) {
    logger.warn({ symbol, error: err.message }, 'Could not fetch context for symbol');
    return null;
  }
}

function formatContextForPrompt(summary, stockContexts) {
  const portfolioSection = [
    `Cash balance: $${summary.balance.toLocaleString()}`,
    `Total invested: $${summary.total_invested.toLocaleString()}`,
    `Number of holdings: ${summary.holdings_count}`,
  ].join('\n');

  const stockSections = stockContexts
    .filter(Boolean)
    .map((ctx) => {
      const lines = [
        `\n## ${ctx.symbol} — $${ctx.currentPrice}`,
        `RSI(14): ${ctx.indicators.rsi?.value} (${ctx.indicators.rsi?.signal})`,
        `SMA(20): $${ctx.indicators.sma20?.value} (${ctx.indicators.sma20?.signal})`,
        `MACD trend: ${ctx.indicators.macd?.trend} (histogram: ${ctx.indicators.macd?.histogram})`,
        `Bollinger Bands: upper $${ctx.indicators.bollingerBands?.upper} / lower $${ctx.indicators.bollingerBands?.lower} (${ctx.indicators.bollingerBands?.signal})`,
      ];

      if (ctx.holding) {
        lines.push(
          `Current holding: ${ctx.holding.quantity} shares @ avg $${ctx.holding.avgBuyPrice}`,
          `P&L: $${ctx.holding.pnl} (${ctx.holding.pnlPercent}%)`
        );
      } else {
        lines.push('Not currently held — potential buy candidate');
      }

      return lines.join('\n');
    })
    .join('\n');

  return `Portfolio Summary:\n${portfolioSection}\n\nStock Analysis:${stockSections}`;
}

async function getSuggestions(userId) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }

  // Fetch user portfolio
  const [holdings, summary] = await Promise.all([
    getHoldings(userId),
    getSummary(userId),
  ]);

  // Only analyse stock holdings (not crypto — indicators are stocks-only)
  const stockHoldings = holdings.filter((h) => h.market_type === 'stock');
  const heldSymbols = new Set(stockHoldings.map((h) => h.symbol.toUpperCase()));

  // Candidates to analyse: held stocks + up to 4 watchlist stocks not already held
  const watchlistToCheck = WATCHLIST_CANDIDATES
    .filter((s) => !heldSymbols.has(s))
    .slice(0, 4);

  // Fetch all contexts in parallel
  const [heldContexts, watchlistContexts] = await Promise.all([
    Promise.all(stockHoldings.map((h) => buildStockContext(h.symbol, h))),
    Promise.all(watchlistToCheck.map((s) => buildStockContext(s))),
  ]);

  const allContexts = [...heldContexts, ...watchlistContexts].filter(Boolean);

  if (allContexts.length === 0) {
    return { suggestions: [], message: 'No stock data available to analyse.' };
  }

  const contextText = formatContextForPrompt(summary, allContexts);

  const llm = new ChatOpenAI({
    openAIApiKey: process.env.OPENAI_API_KEY,
    modelName: 'gpt-4o-mini',
    temperature: 0.2,
  });

  const systemPrompt = `You are a trading bot for StockRush, a paper trading simulator. Analyse the portfolio and technical indicator data provided and suggest up to 3 trades.

Rules:
- Only suggest trades supported by the technical data
- For each suggestion include: action (BUY/SELL/HOLD), symbol, confidence (high/medium/low), reasoning (1-2 sentences referencing specific indicators), and suggestedQuantity (a reasonable number given the cash balance and position size)
- Never suggest risking more than 20% of cash balance on a single trade
- Respond ONLY with a valid JSON array of suggestions, no other text

Example format:
[
  {
    "action": "BUY",
    "symbol": "AAPL",
    "confidence": "high",
    "reasoning": "RSI at 42 shows the stock is approaching oversold territory while MACD is turning bullish, suggesting a buying opportunity.",
    "suggestedQuantity": 5
  }
]`;

  const response = await llm.invoke([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: contextText },
  ]);

  let suggestions;
  try {
    const raw = response.content.trim().replace(/```json|```/g, '');
    suggestions = JSON.parse(raw);
    // Cap at 3 suggestions
    suggestions = suggestions.slice(0, 3);
  } catch {
    logger.error({ raw: response.content }, 'Failed to parse trading bot JSON response');
    throw new Error('Trading bot returned an unexpected response format');
  }

  return { suggestions, analysedSymbols: allContexts.map((c) => c.symbol) };
}

module.exports = { getSuggestions };

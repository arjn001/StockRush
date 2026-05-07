const cache = require('./cacheService');
const { fetchStockHistory } = require('./yahooFinanceAdapter');
const { getCryptoHistory } = require('./coinGeckoService');

const INDICATORS_TTL = 60; // seconds

// ── Math helpers ─────────────────────────────────────────────────────────────

function ema(prices, period) {
  const k = 2 / (period + 1);
  let emaPrev = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < prices.length; i++) {
    emaPrev = prices[i] * k + emaPrev * (1 - k);
  }

  return emaPrev;
}

function emaArray(prices, period) {
  const k = 2 / (period + 1);
  const result = [];
  let emaPrev = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  result.push(emaPrev);

  for (let i = period; i < prices.length; i++) {
    emaPrev = prices[i] * k + emaPrev * (1 - k);
    result.push(emaPrev);
  }

  return result;
}

// ── Indicators ────────────────────────────────────────────────────────────────

function calcSMA(prices, period = 20) {
  if (prices.length < period) return null;

  const slice = prices.slice(-period);
  const value = slice.reduce((a, b) => a + b, 0) / period;

  return {
    value: parseFloat(value.toFixed(2)),
    period,
    signal: prices[prices.length - 1] > value ? 'bullish' : 'bearish',
  };
}

function calcRSI(prices, period = 14) {
  if (prices.length < period + 1) return null;

  const changes = prices.slice(-period - 1).map((p, i, arr) =>
    i === 0 ? 0 : p - arr[i - 1]
  ).slice(1);

  const gains = changes.map((c) => (c > 0 ? c : 0));
  const losses = changes.map((c) => (c < 0 ? Math.abs(c) : 0));

  const avgGain = gains.reduce((a, b) => a + b, 0) / period;
  const avgLoss = losses.reduce((a, b) => a + b, 0) / period;

  if (avgLoss === 0) return { value: 100, period, signal: 'overbought' };

  const rs = avgGain / avgLoss;
  const value = parseFloat((100 - 100 / (1 + rs)).toFixed(2));

  let signal = 'neutral';
  if (value >= 70) signal = 'overbought';
  else if (value <= 30) signal = 'oversold';

  return { value, period, signal };
}

function calcMACD(prices, fastPeriod = 12, slowPeriod = 26, signalPeriod = 9) {
  if (prices.length < slowPeriod + signalPeriod) return null;

  const ema12Array = emaArray(prices, fastPeriod);
  const ema26Array = emaArray(prices, slowPeriod);

  // Align arrays — ema26 starts later so trim ema12 to match length
  const offset = ema12Array.length - ema26Array.length;
  const macdLine = ema26Array.map((v, i) => ema12Array[i + offset] - v);

  const signalLine = emaArray(macdLine, signalPeriod);
  const lastMACD = macdLine[macdLine.length - 1];
  const lastSignal = signalLine[signalLine.length - 1];
  const histogram = lastMACD - lastSignal;

  return {
    macd: parseFloat(lastMACD.toFixed(4)),
    signal: parseFloat(lastSignal.toFixed(4)),
    histogram: parseFloat(histogram.toFixed(4)),
    trend: histogram > 0 ? 'bullish' : 'bearish',
  };
}

function calcBollingerBands(prices, period = 20, stdDevMultiplier = 2) {
  if (prices.length < period) return null;

  const slice = prices.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / period;
  const variance = slice.reduce((sum, p) => sum + Math.pow(p - middle, 2), 0) / period;
  const stdDev = Math.sqrt(variance);

  const upper = middle + stdDevMultiplier * stdDev;
  const lower = middle - stdDevMultiplier * stdDev;
  const currentPrice = prices[prices.length - 1];
  const bandWidth = ((upper - lower) / middle) * 100;

  let signal = 'neutral';
  if (currentPrice >= upper) signal = 'overbought';
  else if (currentPrice <= lower) signal = 'oversold';

  return {
    upper: parseFloat(upper.toFixed(2)),
    middle: parseFloat(middle.toFixed(2)),
    lower: parseFloat(lower.toFixed(2)),
    bandwidth: parseFloat(bandWidth.toFixed(2)),
    signal,
  };
}

// ── Public API ────────────────────────────────────────────────────────────────

async function getIndicators(symbol, assetType = 'stock') {
  const cacheKey = `indicators:${assetType}:${symbol.toLowerCase()}`;
  const cached = await cache.get(cacheKey);
  if (cached) return cached;

  // Fetch history based on asset type
  let history;
  if (assetType === 'crypto') {
    history = await getCryptoHistory(symbol, '90d');
  } else {
    history = await fetchStockHistory(symbol);
  }

  if (!history || history.length < 30) {
    throw new Error(`Not enough historical data for ${symbol}`);
  }

  const prices = history.map((h) => h.price);
  const currentPrice = prices[prices.length - 1];

  const indicators = {
    symbol: symbol.toUpperCase(),
    assetType,
    currentPrice: parseFloat(currentPrice.toFixed(2)),
    sma20: calcSMA(prices, 20),
    rsi14: calcRSI(prices, 14),
    macd: calcMACD(prices),
    bollingerBands: calcBollingerBands(prices, 20),
    calculatedAt: new Date().toISOString(),
  };

  await cache.set(cacheKey, indicators, INDICATORS_TTL);
  return indicators;
}

module.exports = { getIndicators, calcSMA, calcRSI, calcMACD, calcBollingerBands };

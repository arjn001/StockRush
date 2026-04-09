const { Document } = require('langchain/document');

const learningDocuments = [
  {
    pageContent: `What is RSI (Relative Strength Index)?
RSI is a momentum oscillator that measures the speed and magnitude of price changes.
Range: 0-100. Above 70 = Overbought, Below 30 = Oversold.
Formula: RSI = 100 - (100 / (1 + RS)) where RS = Avg Gain / Avg Loss over 14 periods.
Use: Identify potential reversal points and trend strength.`,
    metadata: { topic: 'technical-analysis', indicator: 'RSI' },
  },
  {
    pageContent: `What is SMA (Simple Moving Average)?
SMA smooths price data by calculating the average price over N periods.
Calculation: Sum of closing prices / Number of periods.
Common periods: 20 (short-term), 50 (medium-term), 200 (long-term).
Use: Identify trend direction and support/resistance levels.`,
    metadata: { topic: 'technical-analysis', indicator: 'SMA' },
  },
  {
    pageContent: `What is MACD (Moving Average Convergence Divergence)?
MACD shows relationship between two moving averages.
Calculation: MACD Line = 12-period EMA - 26-period EMA
Signal Line = 9-period EMA of MACD Line
Histogram = MACD Line - Signal Line
Use: Identify trend changes and momentum shifts.`,
    metadata: { topic: 'technical-analysis', indicator: 'MACD' },
  },
  {
    pageContent: `What is Bollinger Bands?
Bollinger Bands consist of 3 lines: Middle band (20-period SMA), Upper band (SMA + 2 std dev), Lower band (SMA - 2 std dev).
Use: Identify overbought/oversold conditions and volatility.
Trading signal: Price touches upper band = potential overbought, Price touches lower band = potential oversold.`,
    metadata: { topic: 'technical-analysis', indicator: 'Bollinger-Bands' },
  },
  {
    pageContent: `Stock Market Basics for Beginners
A stock represents ownership in a company. Buy low, sell high to make profit.
Key terms: Dividend (company pays shareholders), P/E ratio (price-to-earnings), Market cap (total value).
Risk: Market volatility can cause losses. Diversify your portfolio.`,
    metadata: { topic: 'fundamentals', category: 'stocks' },
  },
  {
    pageContent: `Cryptocurrency Basics
Cryptocurrencies are digital assets using blockchain technology.
Bitcoin (BTC): First and most popular crypto.
Ethereum (ETH): Supports smart contracts and DeFi.
Volatility: Much higher than stocks. Research before investing.`,
    metadata: { topic: 'fundamentals', category: 'crypto' },
  },
];

// Convert to LangChain Document format
const documents = learningDocuments.map(
  (doc) =>
    new Document({
      pageContent: doc.pageContent,
      metadata: doc.metadata,
    })
);

module.exports = { documents };
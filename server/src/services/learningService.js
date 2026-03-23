async function getExternalResources() {
  return [
    {
      id: 'investing-basics',
      objective: 'Foundational market exposure',
      status: 'ok',
      reason: null,
      title: 'Why Beginner Investors Start With Broad Market Exposure',
      summary: 'A starter article slot for explaining why many beginners first learn with broad market exposure before concentrating into individual names.',
      imageUrl: null,
      articleUrl: 'https://example.com/learning/investing-basics',
      source: 'StockRush Learning Feed',
      publishedAt: '2026-03-22T00:00:00.000Z',
      relatedMarket: {
        symbol: 'SPY',
        name: 'SPDR S&P 500 ETF Trust',
        price: 0,
        change_24h: 0,
        market_type: 'etf',
        resolutionSource: 'fallback',
        matchedOn: 'SPY',
      },
      moderation: null,
    },
    {
      id: 'diversification',
      objective: 'Portfolio construction',
      status: 'ok',
      reason: null,
      title: 'How Diversification Changes Risk For New Portfolios',
      summary: 'A learning-feed placeholder article for comparing concentration versus spread exposure and why portfolio shape matters early.',
      imageUrl: null,
      articleUrl: 'https://example.com/learning/diversification',
      source: 'StockRush Learning Feed',
      publishedAt: '2026-03-22T00:00:00.000Z',
      relatedMarket: {
        symbol: 'VTI',
        name: 'Vanguard Total Stock Market ETF',
        price: 0,
        change_24h: 0,
        market_type: 'etf',
        resolutionSource: 'fallback',
        matchedOn: 'VTI',
      },
      moderation: null,
    },
  ];
}

module.exports = {
  getExternalResources,
};

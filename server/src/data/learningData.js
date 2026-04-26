// Server-side copy of the learning lesson data, adapted from client/src/data/learningContent.ts.
// Used by ragService to build the vector store for the AI education bot.

const LEARNING_LESSONS = [
  {
    id: 'stocks-101',
    title: 'Stocks 101',
    topic: 'Core Concepts',
    description: 'Learn what a stock represents and why the market values ownership the way it does.',
    sections: [
      {
        label: 'What It Means',
        body: 'A stock is an ownership slice of a company. Buying a share means you own a tiny part of the business.',
      },
      {
        label: 'Why It Matters',
        body: 'Ownership gives beginners a clearer frame for price moves, risk, and long-term investing decisions.',
      },
      {
        label: 'Watch For',
        body: 'Owning a stock does not guarantee profit. Market price still depends on what buyers and sellers are willing to pay.',
      },
    ],
  },
  {
    id: 'risk-diversification',
    title: 'Risk and Diversification',
    topic: 'Portfolio Basics',
    description: 'See why spreading positions matters and how concentration can change the shape of a portfolio.',
    sections: [
      {
        label: 'What It Means',
        body: 'Diversification spreads your capital across multiple ideas so one position does not dominate the outcome.',
      },
      {
        label: 'Why It Matters',
        body: 'A concentrated portfolio can swing hard on one bad earnings report, one sector selloff, or one wrong thesis.',
      },
      {
        label: 'Watch For',
        body: 'Diversification lowers concentration risk, but it does not remove volatility or guarantee positive returns.',
      },
    ],
  },
  {
    id: 'price-charts',
    title: 'Reading Price Charts',
    topic: 'Market Literacy',
    description: 'Use timeframe and trend to read a chart without reacting to every short-term move.',
    sections: [
      {
        label: 'What It Means',
        body: 'A price chart is a visual timeline of how an asset moved over a chosen period.',
      },
      {
        label: 'Why It Matters',
        body: 'Changing the timeframe reveals whether a dramatic move is noise, a pullback, or part of a larger trend.',
      },
      {
        label: 'Watch For',
        body: 'Short windows can exaggerate noise. Always check context before reading too much into one move.',
      },
    ],
  },
];

const KEY_ARTICLES = [
  {
    id: 'ownership',
    topic: 'Core Concepts',
    title: 'What Owning a Stock Really Means',
    summary:
      'A stock represents ownership, not a loan. That framing helps beginners understand why price moves and risk are tied to market expectations.',
  },
  {
    id: 'diversification',
    topic: 'Portfolio Basics',
    title: 'Why Diversification Matters Early',
    summary:
      'Spreading exposure can reduce the damage from one bad position and helps beginners avoid concentration mistakes too early.',
  },
  {
    id: 'timeframe',
    topic: 'Market Literacy',
    title: 'How Timeframe Changes a Price Story',
    summary:
      'A one-day move and a one-year trend can say very different things. Timeframe is often the first thing to check before reacting.',
  },
];

module.exports = { LEARNING_LESSONS, KEY_ARTICLES };

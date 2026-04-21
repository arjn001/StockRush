/**
 * Provider registry — maps a marketType string to its realtime provider.
 *
 * SRP: hold providers and return them by marketType. OCP seam: adding a new
 * market (Kraken, IEX, Finnhub) is a one-line edit to the bootstrap array,
 * not a change to the stream service or orchestrator.
 */

function createProviderRegistry({ providers = [] } = {}) {
  const byMarketType = new Map();

  for (const provider of providers) {
    if (!provider || !provider.marketType) continue;
    if (byMarketType.has(provider.marketType)) {
      // Fail fast at boot rather than silently shadowing a provider —
      // the bootstrap misconfiguration is the bug, not a runtime condition.
      throw new Error(
        `duplicate provider for marketType "${provider.marketType}"`
      );
    }
    byMarketType.set(provider.marketType, provider);
  }

  return {
    getProvider(marketType) {
      return byMarketType.get(marketType) || null;
    },
    listMarketTypes() {
      // Fresh array per call so callers can mutate without corrupting state.
      return Array.from(byMarketType.keys());
    },
  };
}

module.exports = { createProviderRegistry };

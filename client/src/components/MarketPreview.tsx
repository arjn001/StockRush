/**
 * MarketPreview — market snapshot card shown on the login/register page.
 *
 * Renders the interactive S&P 500 chart (SPChart) inside a styled card.
 */

import SPChart from './SPChart'

function MarketPreview() {
  return (
    <section className="w-full h-full rounded-2xl border border-grape-light bg-grape/60 p-6 space-y-4 flex flex-col">
      <SPChart />
    </section>
  )
}

export default MarketPreview

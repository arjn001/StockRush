function LearnPage() {
  return (
    <div className="space-y-6">
      <div className="rounded-[28px] border border-border bg-surface p-8">
        <div className="inline-flex rounded-full border border-blue/20 bg-blue/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-blue">
          Learning Lab
        </div>
        <h1 className="mt-4 text-4xl font-extrabold text-text">Learning Panel</h1>
        <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
          Baseline page added to `STOCK-118` so the learning panel can be built incrementally in small, working commits.
        </p>
      </div>

      <section className="rounded-[28px] border border-border bg-surface p-6">
        <h2 className="text-lg font-semibold text-text">Coming Next</h2>
        <p className="mt-2 text-sm text-muted">
          The next small change will add the lesson node graph and stop node selection from reloading the full page.
        </p>
      </section>
    </div>
  );
}

export default LearnPage;

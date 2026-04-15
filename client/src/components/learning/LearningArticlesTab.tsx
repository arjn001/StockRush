import { KEY_ARTICLES } from '../../data/learningContent';

export function LearningArticlesTab() {
  return (
    <section className="rounded-[28px] border border-border bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text">Key Articles</h2>
          <p className="mt-2 text-sm text-muted">
            Short reading cards for learners who want the concept without stepping through the node graph.
          </p>
        </div>
        <span className="rounded-full bg-blue/10 px-3 py-1 text-xs font-semibold text-blue">
          Reading Lane
        </span>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {KEY_ARTICLES.map((article) => (
          <article key={article.id} className="rounded-2xl border border-border bg-surface-alt p-5">
            <div className="flex items-center justify-between gap-3">
              <span className="rounded-full bg-green/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest text-green">
                {article.topic}
              </span>
              <span className="text-[11px] text-muted">{article.readTime}</span>
            </div>
            <h3 className="mt-4 text-lg font-semibold text-text">{article.title}</h3>
            <p className="mt-3 text-sm leading-7 text-muted">{article.summary}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

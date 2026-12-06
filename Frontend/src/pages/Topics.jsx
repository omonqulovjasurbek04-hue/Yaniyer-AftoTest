import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead, SearchBox, NumBadge } from '../components/ui.jsx';
import { topics, progress } from '../lib/questions.js';

export default function Topics() {
  const { t, topicName } = useApp();
  const [query, setQuery] = useState('');
  const list = useMemo(() => {
    const s = query.trim().toLowerCase();
    return topics
      .map((tp, i) => ({ tp, i }))
      .filter(({ tp }) => !s || topicName(tp).toLowerCase().includes(s));
  }, [query, topicName]);

  return (
    <>
      <PageHead title={t('topics')} sub={`${topics.length} ${t('topicsHead')}`} />
      <SearchBox value={query} onChange={setQuery} placeholder={t('topicSearch')} />
      <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2 md:gap-3">
        {list.map(({ tp, i }) => {
          const p = progress(tp.ids);
          return (
            <li key={tp.key}>
              <Link
                to={`/quiz/topic/${tp.key}`}
                style={{ animationDelay: Math.min(i * 35, 200) + 'ms' }}
                className="flex h-full animate-enter items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card active:bg-high"
              >
                <NumBadge n={i + 1} />
                <span className="min-w-0 flex-1">
                  <strong className="block font-fh text-base font-bold leading-[22px]">{topicName(tp)}</strong>
                  <small className="block text-xs leading-4 tabular-nums text-mute">
                    {tp.ids.length} {t('qN')} · {p.seen} {t('answered')}
                  </small>
                  <span className="mt-2 block h-1 overflow-hidden rounded-full bg-high">
                    <i className="block h-full rounded-full bg-pri" style={{ width: p.pct + '%' }} />
                  </span>
                </span>
                <span className="font-fh text-sm font-bold tabular-nums text-acc">{p.pct}%</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </>
  );
}

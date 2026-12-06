import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../context/AppContext.jsx';
import { PageHead, SearchBox } from '../components/ui.jsx';

export default function Cheat() {
  const { t, tx, questions } = useApp();
  const [raw, setRaw] = useState('');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(60);
  const listRef = useRef([]);

  useEffect(() => {
    const tm = setTimeout(() => setQuery(raw), 150);
    return () => clearTimeout(tm);
  }, [raw]);

  const list = useMemo(() => {
    const s = query.trim().toLowerCase();
    return questions.filter((q) => !s || (tx(q.q) + ' ' + tx(q.o[q.c]) + ' ' + q.id).toLowerCase().includes(s));
  }, [query, questions, tx]);

  listRef.current = list;

  useEffect(() => {
    setShown(60);
  }, [query]);

  useEffect(() => {
    const body = document.getElementById('app-body');
    if (!body) return;
    const onScroll = () => {
      if (body.scrollTop + body.clientHeight > body.scrollHeight - 400 && shown < listRef.current.length) {
        setShown((s) => Math.min(listRef.current.length, s + 60));
      }
    };
    body.addEventListener('scroll', onScroll);
    return () => body.removeEventListener('scroll', onScroll);
  }, [shown]);

  const visible = list.slice(0, shown);

  return (
    <>
      <PageHead title={t('cheat')} sub={t('cheatSub')} back="/home" />
      <SearchBox value={raw} onChange={setRaw} placeholder={t('search')} />
      <p className="-mx-0 -mt-1 mb-0 px-1 text-xs text-mute">
        {list.length} {t('nRes')}
      </p>
      <div className="grid gap-2">
        {visible.map((q) => (
          <div key={q.id} className="rounded-2xl border border-line bg-low px-4 py-3">
            <span className="font-mono text-[11px] leading-[14px] text-mute">{q.id}</span>
            <p className="mt-1 text-[14.5px] leading-[1.4]" style={{ fontSize: 'calc(14.5px * var(--fz))' }}>
              {tx(q.q)}
            </p>
            <p className="mt-1 text-[14.5px] font-semibold leading-[1.4] text-acc" style={{ fontSize: 'calc(14.5px * var(--fz))' }}>
              ✓ {tx(q.o[q.c])}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

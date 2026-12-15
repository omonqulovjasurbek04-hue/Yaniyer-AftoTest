import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import { PageHead } from '../components/ui.jsx';
import { S } from '../lib/store.js';

const IC = { hard: 'split', img: 'image', noimg: 'text', yesno: 'check', new: 'sparkle', weak: 'target', rand: 'shuffle' };

export default function Special() {
  const { t, questions } = useApp();
  const st = S.stats();
  const cnt = {
    hard: questions.filter((q) => q.optionCount >= 5).length,
    img: questions.filter((q) => q.img).length,
    noimg: questions.filter((q) => !q.img).length,
    yesno: questions.filter((q) => q.optionCount === 2).length,
    new: questions.filter((q) => !(q.id in st)).length,
    rand: 20,
  };
  return (
    <>
      <PageHead title={t('special')} sub={t('specialSub')} back="/home" />
      <div className="grid gap-2 md:grid-cols-2 md:gap-3">
        {t('sp').map(([k, name, desc]) => (
          <Link
            key={k}
            to={`/quiz/special/${k}`}
            className="flex items-center gap-3 rounded-2xl border border-line bg-low px-4 py-3 transition-colors hover:border-secline hover:bg-card"
          >
            <Icon name={IC[k]} className="text-acc" />
            <div className="flex-1">
              <b className="block font-fh text-base font-bold leading-[22px]">{name}</b>
              <small className="text-xs leading-4 text-mute">{desc}</small>
            </div>
            {cnt[k] != null ? <span className="font-fh text-sm font-bold tabular-nums text-acc">{cnt[k]}</span> : null}
          </Link>
        ))}
      </div>
    </>
  );
}

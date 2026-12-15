import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';
import Icon from '../components/Icon.jsx';
import QuizVideoPlayer from '../components/QuizVideoPlayer.jsx';
import 'video.js/dist/video-js.css';
import '../components/QuizVideoPlayer.css';
import { CB, PageHead, Tabs, TopBar } from '../components/ui.jsx';
import { APP } from '../lib/config.js';
import { S } from '../lib/store.js';
import { L } from '../lib/license.js';
import { byId, tickets, topics, all, questions, progress, imgSrc, hasLocalVideo, FREE_VID } from '../lib/questions.js';
import { fmt, shuffle, cx } from '../lib/utils.js';
import { fetchWithAuth, request } from '../lib/api.js';
import { videoDownloadLabel } from '../lib/videoDownload.js';

const BTN =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[14px] border border-line bg-card px-5 font-fh text-[15px] font-bold leading-5 transition-colors hover:bg-high disabled:opacity-50';
const BTNP = BTN + ' border-pri bg-pri text-onpri hover:bg-onpric';
const getLogo = () => imgSrc('logo.webp');

function special(p) {
  const st = S.stats();
  const f = {
    hard: (q) => q.optionCount >= 5,
    img: (q) => !!q.img,
    noimg: (q) => !q.img,
    yesno: (q) => q.optionCount === 2,
    new: (q) => !(q.id in st),
  };
  if (p === 'rand') return shuffle(all).slice(0, 20);
  if (p === 'weak') {
    const cnt = {};
    S.mistakes().forEach((id) => {
      const q = byId[id];
      if (q) cnt[q.topic] = (cnt[q.topic] || 0) + 1;
    });
    const best = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || topics.slice().sort((a, b) => progress(a.ids).pct - progress(b.ids).pct)[0].key;
    return shuffle(questions.filter((q) => q.topic === best).map((q) => q.id));
  }
  return shuffle(questions.filter(f[p] || f.hard).map((q) => q.id));
}

function setupQuiz(mode, arg, t, topicName) {
  const c = { nav: true, limit: 0, maxWrong: 0, stopOnWrong: false, auto: 0, back: '/home' };
  let ids = [];
  let title = '';
  let empty = t('emptyQ');
  switch (mode) {
    case 'ticket': {
      const n = +arg || 1;
      ids = tickets[n - 1] || [];
      title = t('ticket') + ' ' + n;
      c.back = '/tickets';
      c.ticket = n;
      c.video = true;
      break;
    }
    case 'topic': {
      const tp = topics.find((x) => x.key === arg) || topics[0];
      ids = tp.ids;
      title = topicName(tp);
      c.back = arg === 'sign' ? '/home' : '/topics';
      break;
    }
    case 'special': {
      const sp = t('sp').find((x) => x[0] === arg) || t('sp')[0];
      ids = special(sp[0]);
      title = sp[1];
      c.back = '/special';
      break;
    }
    case 'mistakes':
      ids = S.mistakes().filter((id) => byId[id]);
      title = t('mistakes');
      empty = t('emptyMist');
      c.list = 'mist';
      break;
    case 'saved':
      ids = S.saved().filter((id) => byId[id]);
      title = t('saved');
      empty = t('emptySaved');
      c.list = 'saved';
      break;
    case 'exam':
      ids = shuffle(all).slice(0, 20);
      title = t('exam');
      c.limit = 1500;
      c.maxWrong = 3;
      break;
    case 'survival':
      ids = shuffle(all);
      title = t('survival');
      c.nav = false;
      c.stopOnWrong = true;
      c.rec = 'survival';
      break;
    case 'blitz':
      ids = shuffle(all);
      title = t('blitz');
      c.nav = false;
      c.limit = 180;
      c.auto = 1;
      c.rec = 'blitz';
      break;
    default: {
      mode = 'marathon';
      const m = S.marathon();
      if (m && m.order && m.order.length === all.length && m.order.every((id) => byId[id])) {
        ids = m.order;
        c.resume = m;
      } else ids = shuffle(all);
      title = t('marathon');
      c.nav = false;
      c.persist = true;
    }
  }
  return { mode, ids, title, empty, c };
}

function freshState(cfg) {
  const r = cfg.c.resume;
  return {
    i: r ? Math.min(r.i || 0, cfg.ids.length - 1) : 0,
    ans: r?.grades ? r.ans || {} : {},
    grades: r?.grades || {},
    t0: Date.now(),
    done: false,
    perm: {},
    badVid: {},
    vid: {},
    vidAuto: {},
  };
}

export default function Quiz() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);
  if (!online) return <main role="status">Biletni ishlash uchun internetga ulaning.</main>;
  return <OnlineQuiz />;
}

function OnlineQuiz() {
  const { t, tx, topicName, toast, openLightbox } = useApp();
  const loc = useLocation();
  const navigate = useNavigate();
  const parts = loc.pathname.replace(/^\/quiz\/?/, '').split('/').filter(Boolean);
  const mode = parts[0] || 'marathon';
  const arg = parts[1];
  const SET = useMemo(() => S.settings(), []);
  const [cfg, setCfg] = useState(() => setupQuiz(mode, arg, t, topicName));
  const stRef = useRef(null);
  if (!stRef.current) stRef.current = freshState(cfg);
  const [rev, force] = useReducer((x) => x + 1, 0);
  const [now, setNow] = useState(Date.now());
  const [result, setResult] = useState(null);
  const resultRef = useRef(null);
  resultRef.current = result;
  const [vd, setVd] = useState({ total: 0, done: 0 });
  const bodyRef = useRef(null);
  const navRef = useRef(null);
  const vcRef = useRef({ blob: {}, total: 0, done: 0, alive: false, ctl: null });
  const timeouts = useRef([]);

  const st = stRef.current;
  const n = () => cfg.ids.length;
  const Q = (i) => byId[cfg.ids[i]];
  const score = () => {
    let ok = 0;
    let bad = 0;
    for (const k in st.ans) {
      const q = Q(k);
      if (q) st.grades[k] ? ok++ : bad++;
    }
    return { ok, bad, answered: ok + bad };
  };
  const elapsed = () => (Date.now() - st.t0) / 1000;
  const reveal = (i) => st.done || (st.ans[i] != null && !SET.examView);
  const perm = (i) => {
    if (!Q(i)) return [];
    if (!st.perm[i]) {
      const indices = Array.from({ length: Q(i).optionCount }, (_, index) => index);
      st.perm[i] = SET.shufA ? shuffle(indices) : indices;
    }
    return st.perm[i];
  };
  const vidAllowed = (q) => !!(cfg.c.video && hasLocalVideo(q) && !APP.unavailableVideos.includes(q.vid) && (FREE_VID.includes(q.ticket) || L.hasVideo()));
  const vidReady = (q) => vidAllowed(q) && !!APP.videoBase && !st.badVid[q.id];

  const schedule = (fn, ms) => {
    const id = setTimeout(() => {
      timeouts.current = timeouts.current.filter((x) => x !== id);
      fn();
    }, ms);
    timeouts.current.push(id);
    return id;
  };
  const clearTimers = () => {
    timeouts.current.forEach(clearTimeout);
    timeouts.current = [];
  };

  const buildResult = (sc) => {
    let head = t('done');
    let cls = '';
    if (cfg.mode === 'exam') {
      const pass = sc.bad <= 2 && sc.answered === n();
      head = pass ? t('passedExam') : t('failedExam');
      cls = pass ? 'ok' : 'bad';
    }
    const why = { timeUp: t('timeUp'), tooMany: t('tooMany'), firstWrong: t('firstWrong') }[st.reason] || '';
    return {
      head,
      cls,
      ok: sc.ok,
      bad: sc.bad,
      spent: st.spent || 0,
      newRec: !!st.newRec,
      why,
      hasRec: !!cfg.c.rec,
      rec: cfg.c.rec ? S.record(cfg.c.rec) : 0,
      nav: !!cfg.c.nav,
      back: cfg.c.back,
      total: n(),
    };
  };

  const showResult = () => setResult(buildResult(score()));

  const finish = (reason, delay) => {
    const s = stRef.current;
    if (s.done) return;
    s.done = true;
    s.reason = reason;
    s.spent = Math.min((Date.now() - s.t0) / 1000, cfg.c.limit || Infinity);
    const sc = score();
    if (cfg.c.ticket) S.setTicket(cfg.c.ticket, sc.ok);
    if (cfg.c.persist && reason === 'done') S.setMarathon(null);
    if (cfg.c.rec) s.newRec = S.setRecord(cfg.c.rec, sc.ok);
    const data = buildResult(sc);
    force();
    if (delay) schedule(() => setResult(data), delay);
    else setResult(data);
  };

  const goTo = (j) => {
    const s = stRef.current;
    if (j < 0) return;
    if (j >= n()) return s.done ? showResult() : next();
    s.i = j;
    if (cfg.c.persist) S.setMarathon({ order: cfg.ids, ans: s.ans, grades: s.grades, i: j });
    force();
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  const next = () => {
    const s = stRef.current;
    if (s.done) return s.i < n() - 1 ? goTo(s.i + 1) : showResult();
    if (!cfg.c.nav && s.ans[s.i] == null) return;
    if (s.i < n() - 1) return goTo(s.i + 1);
    const un = cfg.ids.findIndex((_, k) => s.ans[k] == null);
    if (un >= 0 && cfg.c.nav) return goTo(un);
    finish('done');
  };

  const choose = async (k) => {
    const s = stRef.current;
    if (s.done || s.ans[s.i] != null) return;
    const i = s.i;
    const q = Q(i);
    if (!detail?.options || detail.id !== q.id || s.pending) return;
    s.pending = true;
    let ok;
    try {
      const result = await request('/content/quiz/' + encodeURIComponent(q.id) + '/answer', 'POST', { selected: k, version: detail.ver });
      if (s !== stRef.current || s.done || i !== s.i) return;
      ok = result.correct;
    } catch (err) { toast(err.message); return; }
    finally { s.pending = false; }
    s.grades[i] = ok;
    s.ans[i] = k;
    S.answer(q.id, ok, cfg.mode);
    if (!ok && vidReady(q) && !SET.examView && !s.vid[i]) {
      s.vid[i] = 1;
      s.vidAuto[i] = 1;
    }
    if (cfg.c.persist) S.setMarathon({ order: cfg.ids, ans: s.ans, grades: s.grades, i });
    if (!ok && navigator.vibrate) {
      try {
        navigator.vibrate(60);
      } catch (e) { }
    }
    const sc = score();
    force();
    if (cfg.c.maxWrong && sc.bad >= cfg.c.maxWrong) return finish('tooMany');
    if (cfg.c.stopOnWrong && !ok) return finish('firstWrong', 1100);
    if (sc.answered >= n() && !cfg.c.nav && !cfg.c.persist) return finish('done', 700);
    if (cfg.c.auto) return schedule(() => !stRef.current.done && goTo(stRef.current.i + 1), ok ? 350 : 1000);
    if (SET.auto && (ok || SET.examView) && !s.vid[i] && i < n() - 1)
      schedule(() => {
        const cur = stRef.current;
        if (!cur.done && cur.i === i) goTo(i + 1);
      }, SET.examView ? 250 : 650);
  };

  const resetQuiz = () => {
    clearTimers();
    const s = stRef.current;
    if (cfg.c.persist) S.setMarathon(null);
    setResult(null);
    const nc = setupQuiz(mode, arg, t, topicName);
    setCfg(nc);
    stRef.current = freshState(nc);
    force();
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  };

  const actions = useRef({});
  actions.current = { choose, next, goTo, finish, resetQuiz, perm };

  const empty = n() === 0;
  const sc = empty ? { ok: 0, bad: 0, answered: 0 } : score();
  const i = empty ? 0 : Math.min(st.i, n() - 1);
  const current = empty ? null : Q(i);
  const id = current?.id;
  const [detail, setDetail] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!id) return;
    let active = true;
    request('/content/quiz/' + encodeURIComponent(id)).then(data => {
      if (active) setDetail({ ...data, id });
    }).catch(err => { if (active) setDetail({ id, error: err.message }); });
    return () => { active = false; };
  }, [id, retry]);
  const q = current && { ...current, q: detail?.text, o: detail?.options };

  const a = empty ? null : st.ans[i];
  const answered = a != null;
  const rv = empty ? false : reveal(i);
  const bm = q ? S.isSaved(q.id) : false;
  const many = n() > 40;
  const last = i >= n() - 1;
  const left = cfg.c.limit ? cfg.c.limit - (st.done ? st.spent || 0 : elapsed()) : 0;
  const warn = !!cfg.c.limit && left <= 60;
  const timeText = fmt(cfg.c.limit ? left : st.done ? st.spent || 0 : elapsed());
  const vdText = videoDownloadLabel(vd).replace('Yuklandi:', 'Video tayyor:');

  let nextLbl;
  if (st.done) nextLbl = last ? t('result') : t('nextQ');
  else if (last && sc.answered >= n() - (answered ? 0 : 1)) nextLbl = t('finish');
  else nextLbl = t('nextQ');

  useEffect(() => {
    const id = setInterval(() => {
      const s = stRef.current;
      if (s.done) return;
      setNow(Date.now());
      if (cfg.c.limit && cfg.c.limit - (Date.now() - s.t0) / 1000 <= 0) actions.current.finish('timeUp');
    }, 250);
    return () => clearInterval(id);
  }, [cfg]);

  useEffect(() => {
    const onKey = (e) => {
      if (resultRef.current) return;
      if (document.querySelector('.lightbox-open')) return;
      const d = /^[1-6]$/.test(e.key) ? +e.key : 0;
      if (d) {
        const s = stRef.current;
        const p = actions.current.perm(s.i);
        if (d <= p.length) actions.current.choose(p[d - 1]);
      } else if (e.key === 'ArrowRight') actions.current.next();
      else if (e.key === 'ArrowLeft' && cfg.c.nav) actions.current.goTo(stRef.current.i - 1);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      clearTimers();
      const vc = vcRef.current;
      vc.alive = false;
      try {
        vc.ctl && vc.ctl.abort();
      } catch (e) { }
      for (const k in vc.blob) URL.revokeObjectURL(vc.blob[k]);
      vc.blob = {};
    };
  }, [cfg]);

  useEffect(() => {
    const vc = { blob: {}, total: 0, done: 0, alive: true, ctl: window.AbortController ? new AbortController() : null };
    vcRef.current = vc;
    setVd({ total: 0, done: 0 });
    if (!APP.videoBase || !cfg.c.video || !cfg.c.ticket) {
      return () => {
        vc.alive = false;
      };
    }
    const isAllowed = (q) => !!(cfg.c.video && q.vid && (FREE_VID.includes(q.ticket) || L.hasVideo()));
    const candidates = cfg.ids
      .map((_, k) => (k + stRef.current.i) % n())
      .map((k) => Q(k))
      .filter((qq) => qq && isAllowed(qq));
    const local = candidates.filter(qq => APP.localVideoIds?.includes(qq.vid));
    const order = local.filter(qq => !APP.unavailableVideos.includes(qq.vid));
    vc.total = local.length;
    vc.unavailable = local.length - order.length;
    vc.failed = 0;
    if (!vc.total) return () => (vc.alive = false);
    setVd({ total: vc.total, done: 0, failed: 0, unavailable: vc.unavailable });
    fetchWithAuth(`${APP.api}/content/hls/availability`, { signal: vc.ctl?.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`HLS availability ${response.status}`);
        return response.json();
      })
      .then(({ ids }) => {
        if (!vc.alive) return;
        const ready = new Set(ids);
        vc.done = order.filter(qq => ready.has(qq.vid)).length;
        vc.failed = order.length - vc.done;
        setVd({ total: vc.total, done: vc.done, failed: vc.failed, unavailable: vc.unavailable });
      })
      .catch(() => {
        if (vc.alive) setVd({ total: vc.total, done: 0, failed: order.length, unavailable: vc.unavailable });
      });
    return () => {
      vc.alive = false;
      try {
        vc.ctl && vc.ctl.abort();
      } catch (e) { }
      for (const k in vc.blob) URL.revokeObjectURL(vc.blob[k]);
      vc.blob = {};
    };
  }, [cfg]);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const cur = nav.querySelector('[aria-current="step"]');
    if (cur) nav.scrollLeft = cur.offsetLeft - nav.clientWidth / 2 + cur.offsetWidth / 2;
  }, [rev, cfg, st.done]);

  const swipe = useRef({ sx: 0, sy: 0, on: false });
  const onTouchStart = (e) => {
    if (!e.target.closest('#qs')) return;
    swipe.current.on = true;
    swipe.current.sx = e.touches[0].clientX;
    swipe.current.sy = e.touches[0].clientY;
  };
  const onTouchEnd = (e) => {
    const g = swipe.current;
    if (!g.on) return;
    g.on = false;
    const dx = e.changedTouches[0].clientX - g.sx;
    const dy = e.changedTouches[0].clientY - g.sy;
    if (Math.abs(dx) < 70 || Math.abs(dy) > 50) return;
    const s = stRef.current;
    if (dx < 0) {
      if (cfg.c.nav || s.ans[s.i] != null || s.done) actions.current.next();
    } else if (cfg.c.nav) actions.current.goTo(s.i - 1);
  };

  const toggleBm = () => {
    toast(S.toggleSaved(q.id) ? t('bmOn') : t('bmOff'));
    force();
  };
  const clearList = () => {
    S.clear(cfg.c.list);
    toast(t('cleared'));
    resetQuiz();
  };
  const onVideoError = (qq) => {
    stRef.current.badVid[qq.id] = 1;
    stRef.current.vid[stRef.current.i] = 0;
    force();
  };
  const media = () => {
    if (!q) return null;
    const wrong = answered && rv && !st.grades[i];
    if (vidReady(q) && st.vid[i]) {
      const src = q.vid;
      return (
        <div className="qimg relative block w-full overflow-hidden rounded-2xl border border-line bg-black">
          <div className="videojs-shell rounded-2xl">
          <QuizVideoPlayer
            src={src}
            poster={q.img ? imgSrc(q.img) : undefined}
            autoPlay={!!st.vidAuto[i]}
            muted={!!st.vidAuto[i]}
            onError={() => onVideoError(q)}
            className="block max-h-[42vh] w-full bg-black desk:max-h-[52vh]"
          />
          </div>
          <button
            onClick={() => {
              stRef.current.vid[stRef.current.i] = 0;
              force();
            }}
            className="absolute right-2 top-2 grid h-[34px] w-[34px] place-items-center rounded-full bg-black/60 text-white"
            aria-label={t('close')}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
      );
    }
    const pic = q.img ? (
      <button
        onClick={() => openLightbox(q.img)}
        className="qimg relative block w-full overflow-hidden rounded-2xl border border-line bg-black"
        aria-label="zoom"
      >
        <img src={q.img} alt="" loading="lazy" decoding="async" className="block max-h-[42vh] w-full object-contain desk:max-h-[52vh]" />
        <span className="absolute bottom-2 right-2 grid h-[34px] w-[34px] place-items-center rounded-full bg-black/60 p-1.5 text-white">
          <Icon name="zoom" />
        </span>
      </button>
    ) : (
      <div className="qimg relative block w-full overflow-hidden rounded-2xl border border-line bg-low opacity-90">
        <img src={getLogo()} alt="" loading="lazy" decoding="async" className="block max-h-[42vh] w-full object-contain desk:max-h-[52vh]" />
      </div>
    );
    let over = null;
    if (vidReady(q))
      over = (
        <button
          onClick={() => {
            stRef.current.vid[stRef.current.i] = 1;
            stRef.current.vidAuto[stRef.current.i] = 0;
            force();
          }}
          className="absolute bottom-2 left-2 flex h-9 items-center gap-1.5 rounded-full border border-[rgba(229,193,88,.6)] bg-black/65 pl-2.5 pr-3.5 font-fh text-[13px] font-bold text-[#F2D479]"
          aria-label={t('watchVid')}
        >
          <Icon name="playf" size={20} />
          <span>{t('watchVid')}</span>
        </button>
      );
    else if (cfg.c.video && hasLocalVideo(q) && !APP.unavailableVideos.includes(q.vid) && wrong && !vidAllowed(q))
      over = (
        <Link
          to="/tariffs"
          className="absolute bottom-2 left-2 right-[52px] flex items-center gap-2 rounded-[14px] border border-[rgba(229,193,88,.45)] bg-[rgba(12,11,9,.85)] py-1.5 pl-2.5 pr-1.5 text-[13px] leading-[1.25] text-[#F5F2EB]"
        >
          <Icon name="lock" size={18} className="text-[#E5C158]" />
          <span className="flex-1">{t('vidLocked')}</span>
          <b className="flex-none rounded-[9px] bg-[#E5C158] px-2.5 py-1.5 font-fh text-[13px] font-bold text-[#1A1400]">{t('buy')}</b>
        </Link>
      );
    return (
      <div>
        <div className="relative">
          {pic}
          {over}
        </div>
        {vidAllowed(q) && APP.videoBase && st.badVid[q.id] ? <p className="mt-1 text-center text-xs text-mute">{t('vidNet')}</p> : null}
      </div>
    );
  };

  const nums = (scrollStyle) => {
    if (!cfg.c.nav || empty) return null;
    return (
      <nav
        ref={navRef}
        aria-label={t('question')}
        className={
          scrollStyle
            ? 'no-scrollbar flex flex-none gap-1 overflow-x-auto border-b border-line bg-bg px-4 py-2'
            : 'grid grid-cols-10 gap-1 border-t border-line pt-3 desk:grid-cols-[repeat(20,minmax(0,1fr))]'
        }
      >
        {cfg.ids.map((_, k) => {
          const v = st.ans[k];
          const state = v == null ? '' : reveal(k) ? (st.grades[k] ? 'ok' : 'bad') : 'ans';
          const cur = k === st.i;
          const base = 'h-[30px] rounded-md border font-fh text-xs font-bold tabular-nums transition-colors hover:border-secline desk:h-9';
          let stateCls = 'border-line bg-low text-mute';
          if (state === 'ans') stateCls = 'border-sec bg-secc text-onsecc';
          else if (state === 'ok') stateCls = 'border-[rgba(229,193,88,.5)] bg-pric text-acc';
          else if (state === 'bad') stateCls = 'border-err bg-errc text-onerrc';
          if (cur) stateCls = 'border-pri bg-pri text-onpri';
          return (
            <button
              key={k}
              onClick={() => goTo(k)}
              aria-current={cur ? 'step' : undefined}
              className={cx(
                base,
                scrollStyle && 'h-[34px] w-[38px] shrink-0',
                stateCls,
                cur && state === 'bad' && 'shadow-[inset_0_0_0_2px_var(--err)]'
              )}
            >
              {k + 1}
            </button>
          );
        })}
      </nav>
    );
  };

  if (id && (detail?.id !== id || detail.error)) return <main role="status">
    {detail?.id === id && detail.error ? <>{detail.error} <button onClick={() => setRetry(n => n + 1)}>Qayta urinish</button></> : 'Savol yuklanmoqda…'}
  </main>;
  if (empty) {
    const saved = cfg.mode === 'saved';
    return (
      <div className="flex h-full flex-col bg-bg">
        <TopBar />
        <main className="flex-1 overflow-y-auto">
          <div className="container flex flex-col gap-4 px-4 pb-8 pt-4 desk:gap-6 desk:px-6 desk:pb-12 desk:pt-8">
            <PageHead
              title={cfg.title}
              sub={saved ? undefined : t('mistSub')}
              back={saved ? '/home' : undefined}
            />
            <section className="overflow-hidden rounded-[20px] border border-line bg-low">
              <div className="flex flex-col items-center px-5 py-9 text-center desk:py-12">
                <span className="grid h-20 w-20 place-items-center rounded-full border border-secline bg-pric text-acc shadow-[0_0_0_8px_var(--bg)]">
                  <Icon name={saved ? 'bookmark' : 'alert'} size={36} />
                </span>
                <h2 className="mt-5 font-fh text-xl font-extrabold leading-7 text-balance desk:text-2xl desk:leading-8">
                  {t(saved ? 'emptySavedTitle' : 'emptyMistTitle')}
                </h2>
                <p className="mt-2 max-w-[420px] text-sm leading-6 text-mute">{cfg.empty}</p>
                {saved ? null : (
                  <div className="mt-4 flex max-w-[420px] items-start gap-2.5 rounded-2xl border border-line bg-bg px-4 py-3 text-left">
                    <Icon name="info" size={18} className="mt-0.5 flex-none text-acc" />
                    <p className="text-sm leading-5 text-mute">{t('mistHint')}</p>
                  </div>
                )}
                <div className="mt-6 grid w-full max-w-[420px] gap-2 sm:grid-cols-2">
                  <Link to="/tickets" className={BTNP + ' min-h-[52px] w-full'}>
                    <Icon name="car" size={18} />
                    <span>{t('tickets')}</span>
                  </Link>
                  <Link to="/topics" className={BTN + ' min-h-[52px] w-full'}>
                    <Icon name="book" size={18} />
                    <span>{t('topics')}</span>
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </main>
        <Tabs />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-bg desk:h-auto" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header className="relative z-10 flex-none border-b border-line bg-hdr pt-[var(--st)]">
        <div className="container flex items-center gap-2 px-4 py-3 desk:px-6">
          <Link to={cfg.c.back} className={CB} aria-label={t('back')} data-go={cfg.c.back}>
            <Icon name="arrowl" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col">
            <b className="truncate font-fh text-sm font-bold leading-5 desk:text-base desk:leading-[22px]">{cfg.title}</b>
            <small className="truncate text-xs leading-4 tabular-nums text-mute">
              {i + 1} / {n()} {t('qOf')}{' '}
              {SET.examView && !st.done ? null : (
                <>
                  · <i className="g">✓ {sc.ok}</i> <i className="r">✗ {sc.bad}</i>
                </>
              )}{' '}
              {vdText ? <i className="ml-1 not-italic text-acc">{vdText}</i> : null}
            </small>
          </div>
          <span
            className={
              'inline-flex h-8 flex-none items-center gap-1 rounded-full border border-line bg-card px-3 font-fh text-xs font-bold tabular-nums ' +
              (warn ? 'border-err text-err' : 'text-acc')
            }
            role="status"
          >
            <Icon name="timer" size={16} />
            <span>{timeText}</span>
          </span>
          {cfg.c.list ? (
            <button onClick={clearList} className={CB + ' text-mute'} aria-label={t('clearList')}>
              <Icon name="trash" />
            </button>
          ) : null}
          {cfg.c.persist ? (
            <button onClick={resetQuiz} className={CB + ' text-mute'} aria-label={t('restart')}>
              <Icon name="reset" />
            </button>
          ) : null}
          <button
            onClick={toggleBm}
            aria-pressed={bm}
            aria-label={bm ? t('bmOn') : t('saved')}
            className={CB + (bm ? ' text-acc [&_.icon]:fill-current' : ' text-mute')}
          >
            <Icon name="bookmark" />
          </button>
        </div>
      </header>

      {many ? nums(true) : null}

      <main id="qs" ref={bodyRef} className="flex-1 overflow-y-auto desk:flex-none desk:overflow-visible">
        <div className="container flex flex-col gap-4 px-4 pb-8 pt-4 desk:pb-4 desk:px-6">
          <section className={cx('qgrid', st.vid[i] && vidReady(q) && 'qgrid-video-open')}>
            <h2 className="ga-q qtext m-0 font-fh font-bold text-balance">{tx(q.q)}</h2>
            <div className="ga-media flex flex-col gap-2">{media()}</div>
            <div className="ga-opts flex flex-col gap-2 desk:gap-3" role="group">
              {perm(i).map((k, pos) => {
                let cls = '';
                if (rv) cls = k === a ? (st.grades[i] ? 'ok' : 'bad') : 'dim';
                else if (k === a) cls = 'sel';
                return (
                  <button
                    key={k}
                    data-o={k}
                    disabled={rv}
                    onClick={() => choose(k)}
                    className={
                      'flex w-full items-center gap-3 rounded-2xl border border-line bg-low p-3 text-left transition-colors hover:border-secline hover:bg-card disabled:cursor-default desk:px-4 ' +
                      (cls === 'sel' ? 'border-sec bg-secc ' : '') +
                      (cls === 'ok' ? 'border-pri bg-pric ' : '') +
                      (cls === 'bad' ? 'border-err bg-errc ' : '') +
                      (cls === 'dim' ? 'opacity-55' : '')
                    }
                    style={{ fontSize: 'calc(14px * var(--fz))', lineHeight: 1.4 }}
                  >
                    <span
                      className={
                        'grid h-[34px] w-[34px] flex-none place-items-center rounded-full font-fh text-[13px] font-bold tabular-nums ' +
                        (cls === 'ok'
                          ? 'bg-pri text-onpri'
                          : cls === 'bad'
                            ? 'bg-err text-onerr'
                            : cls === 'sel'
                              ? 'bg-sec text-onpri'
                              : 'bg-high text-mute')
                      }
                    >
                      F{pos + 1}
                    </span>
                    <span className="flex-1">{tx(q.o[k])}</span>
                  </button>
                );
              })}
            </div>
            {rv && q.ex ? (
              <div className="ga-ex rounded-2xl border border-secline bg-pric px-4 py-3 text-onpric" style={{ fontSize: 'calc(13px * var(--fz))', lineHeight: 1.5 }}>
                <b className="mb-1 flex items-center gap-1.5 font-fh text-sm font-bold leading-5 text-acc">
                  <Icon name="info" size={18} />
                  {t('ruleBox')}
                </b>
                {tx(q.ex)}
              </div>
            ) : null}
          </section>
          {!many ? nums(false) : null}
        </div>
      </main>

      {cfg.c.auto && !st.done ? null : (
        <footer className="flex-none border-t border-line bg-lowest pb-[var(--sb)]">
          <div className="container flex items-center gap-2 px-4 py-3 desk:px-6">
            {cfg.c.nav ? (
              <button
                onClick={() => goTo(st.i - 1)}
                disabled={st.i === 0}
                aria-label={t('prev')}
                className={BTN + ' min-h-[46px] px-3.5'}
              >
                <Icon name="chevl" size={18} />
                <span className="hidden sm:inline">{t('prev')}</span>
              </button>
            ) : null}
            {cfg.c.nav && !st.done && !cfg.c.persist ? (
              <button onClick={() => finish('done')} className={BTN + ' min-h-[46px] px-3.5'}>
                {t('finish')}
              </button>
            ) : null}
            <button
              onClick={next}
              disabled={!answered && !st.done && !cfg.c.nav}
              className={BTNP + ' min-h-[46px] flex-1 px-3.5 desk:ml-auto desk:flex-none desk:px-6'}
            >
              <span>{nextLbl}</span>
              <Icon name="chev" size={18} />
            </button>
          </div>
        </footer>
      )}

      {result ? (
        <div
          className="fixed inset-0 z-20 flex items-end justify-center bg-scrim sm:items-center"
          onClick={(e) => e.target === e.currentTarget && setResult(null)}
        >
          <div className="w-full max-w-[560px] animate-up rounded-t-[20px] border border-line bg-low px-5 pb-[calc(20px+var(--sb))] pt-6 sm:rounded-[20px] sm:border-b">
            <h3
              className={
                'mb-1.5 flex items-center justify-center gap-2 text-center font-fh text-[22px] font-extrabold leading-7 ' +
                (result.cls === 'ok' ? 'text-acc' : result.cls === 'bad' ? 'text-err' : '')
              }
            >
              {result.head}
            </h3>
            <div className="text-center font-fh text-[44px] font-extrabold leading-[52px] tabular-nums">
              {result.hasRec ? result.ok : `${result.ok} / ${result.total}`}
            </div>
            <p className="text-center text-mute">{result.newRec ? t('newRecord') : result.why}</p>
            <div className="my-2.5 mb-4 flex justify-around border-y border-line py-3.5">
              <span className="flex flex-col items-center text-xs text-mute">
                {t('correctN')}
                <b className="font-fh text-xl font-extrabold leading-[26px] tabular-nums text-okc">{result.ok}</b>
              </span>
              <span className="flex flex-col items-center text-xs text-mute">
                {t('wrongN')}
                <b className="font-fh text-xl font-extrabold leading-[26px] tabular-nums text-err">{result.bad}</b>
              </span>
              <span className="flex flex-col items-center text-xs text-mute">
                {t('time')}
                <b className="font-fh text-xl font-extrabold leading-[26px] tabular-nums text-on">{fmt(result.spent)}</b>
              </span>
              {result.hasRec ? (
                <span className="flex flex-col items-center text-xs text-mute">
                  {t('record')}
                  <b className="font-fh text-xl font-extrabold leading-[26px] tabular-nums text-on">{result.rec}</b>
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {result.nav ? (
                <button
                  onClick={() => {
                    setResult(null);
                    stRef.current.i = 0;
                    force();
                  }}
                  className={BTN + ' flex-1'}
                >
                  {t('review')}
                </button>
              ) : null}
              <button onClick={() => navigate(result.back)} className={BTN + ' flex-1'}>
                {t('back')}
              </button>
              <button onClick={resetQuiz} className={BTNP + ' flex-1'}>
                {t('again')}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

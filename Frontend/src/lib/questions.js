import { getQuestionBank } from './onlineQuestionBank.js';
import { APP } from './config.js';
import { S } from './store.js';
import { L } from './license.js';
import { IDB } from './idb.js';

const QD = getQuestionBank();
export const bundledImg = new Set(QD.q.map(row => row.image).filter(Boolean));

export const DLIMG = {};

const imgBase = () => APP.imageBase || (APP.contentBase ? APP.contentBase + 'img/' : '');

export const imgSrc = (n) => {
    if (!n) return null;
    if (/^https?:\/\//i.test(n) || n.startsWith('/')) return n;
    const base = imgBase();
    if (bundledImg.has(n)) return base + encodeURIComponent(n) + '?v=' + QD.ver;
    return DLIMG[n] || (base ? base + encodeURIComponent(n) : null);
};

export const questions = QD.q.map((a) => ({
    id: a.id, ticket: a.ticket, n: a.n, optionCount: a.optionCount,
    _img: a.image || null,
    get img() {
        return imgSrc(this._img);
    },
    topic: a.topic,
    vid: a.video || null,
}));

export const FREE_T = APP.freeTickets || 2;
export const FREE_VID = APP.freeVideoTickets || [1];

export const isFree = () => L.plan() === 'free';
export const ticketOpen = (n) => !isFree() || n <= FREE_T;

export const freeOk = (name, a, b) =>
    !name ||
    ['home', 'tickets', 'tariffs', 'profile', 'settings'].includes(name) ||
    (name === 'quiz' && (a === 'mistakes' || a === 'saved' || (a === 'ticket' && +b >= 1 && +b <= FREE_T)));

/** Only clips packaged as encrypted HLS on our server can play; there are no direct video URLs. */
export const hasLocalVideo = (q) => !!q.vid && !!APP.localVideoIds?.includes(q.vid);

export const byId = {};
questions.forEach((q) => (byId[q.id] = q));

export const tickets = [];
questions.forEach((q) => (tickets[q.ticket - 1] = tickets[q.ticket - 1] || []).push(q.id));

export const topics = QD.topics
    .map(([key, uz, ru]) => ({ key, uz, ru, ids: questions.filter((q) => q.topic === key).map((q) => q.id) }))
    .filter((x) => x.ids.length);

export const all = questions.map((q) => q.id);

export const progress = (ids) => {
    const st = S.stats();
    let ok = 0;
    let seen = 0;
    ids.forEach((id) => {
        if (id in st) {
            seen++;
            if (st[id]) ok++;
        }
    });
    return { ok, seen, pct: ids.length ? Math.round((ok * 100) / ids.length) : 0 };
};

export const getQD = () => QD;

export const needImgs = (d) => [...new Set(d.q.map((a) => a.image).filter((n) => n && !bundledImg.has(n)))];

export async function loadImgs() {
    for (const n of needImgs(QD)) {
        try {
            const b = await IDB.get(n);
            if (b) DLIMG[n] = URL.createObjectURL(b);
        } catch (e) { }
    }
}

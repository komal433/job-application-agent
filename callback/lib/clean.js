// Never trust the shape of AI output: force it into what the screens expect.
import { findQuote } from './check.js';

const s = (v, max = 1200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const arr = (v, max) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').slice(0, max) : []);
const STATUS = ['have', 'partial', 'missing'];
// Gemini often copies the bullet symbol, which would then show twice.
const bare = (v) => s(v).replace(/^(?:[•●▪◦·‣*]\s*|[-–]\s+)+/, '');

export const clean = {
  match: (d) => ({
    role: s(d?.role, 120), company: s(d?.company, 120), verdict: s(d?.verdict),
    requirements: arr(d?.requirements, 12)
      .map((r) => ({ need: s(r.need, 160), keyword: s(r.keyword, 60), must: r.must === true, status: STATUS.includes(r.status) ? r.status : 'missing', quote: s(r.quote, 300), tip: s(r.tip, 400) }))
      .filter((r) => r.need),
    questions: arr(d?.questions, 5).map((q) => ({ q: s(q.q, 500), why: s(q.why, 300) })).filter((q) => q.q),
  }),
  rewrite: (d) => ({
    name: s(d?.name, 120), contact: s(d?.contact, 300), headline: s(d?.headline, 160), summary: s(d?.summary),
    sections: arr(d?.sections, 15).map((x) => ({
      title: s(x.title, 80),
      items: arr(x.items, 25).map((i) => ({
        // A heading that only repeats the section title would print twice.
        heading: s(i.heading, 200).toLowerCase() === s(x.title, 80).toLowerCase() ? '' : s(i.heading, 200), meta: s(i.meta, 160),
        bullets: arr(i.bullets, 25)
          .map((b) => ({ before: bare(b.before), after: bare(b.after) || bare(b.before), why: s(b.why, 200) }))
          // A bullet that only repeats the heading (common for degrees) would print twice.
          .filter((b) => b.after && !findQuote(`${s(i.heading, 200)} ${s(i.meta, 160)}`, b.after)),
      })).filter((i) => i.heading || i.bullets.length),
    })).filter((x) => x.items.length),
  }),
  answer: (d) => ({
    thought: s(d?.thought), score: Math.min(5, Math.max(1, Math.round(Number(d?.score)) || 1)),
    worked: s(d?.worked), fix: s(d?.fix), example: s(d?.example, 2000),
  }),
};
export const usable = {
  match: (m) => m.requirements.length > 0 && m.questions.length > 0,
  rewrite: (r) => r.sections.length > 0,
  answer: (a) => Boolean(a.thought),
};

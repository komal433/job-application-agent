import fs from 'node:fs';
import path from 'node:path';

// A daily limit on AI calls so a bug or a busy day can't run up a bill.
const FILE = process.env.USAGE_FILE || path.join(/*turbopackIgnore: true*/ process.cwd(), '.usage.json');
export const CAP = Math.max(0, Number(process.env.DAILY_CALL_CAP ?? 100) || 0);
const store = (globalThis.__usage ??= { day: '', used: 0, loaded: false });

function today() {
  if (!store.loaded) {
    store.loaded = true;
    try { Object.assign(store, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch {}
  }
  const day = new Date().toISOString().slice(0, 10);
  if (store.day !== day) Object.assign(store, { day, used: 0 });
  return store;
}
export const used = () => today().used;
export function takeOne() {
  const s = today();
  if (s.used >= CAP) return false;
  s.used++;
  try { fs.writeFileSync(FILE, JSON.stringify({ day: s.day, used: s.used })); } catch {}
  return true;
}

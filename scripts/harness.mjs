// Node harness: loads the browser-side IRL scripts with minimal DOM stubs so helpers can be exercised quickly.
// Usage: node scripts/harness.mjs <script1.js> <script2.js> ... ; prints helper output and runs the files.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const INJECT = path.join(ROOT, 'build', 'inject.js');

const store = new Map();
const noop = () => {};
const ctx = {
  console, TextEncoder, TextDecoder, crypto: globalThis.crypto, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, String, Number, Promise, Map, Set, URL, URLSearchParams,
  crypto: globalThis.crypto, performance: { now: () => Date.now() },
  localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
  document: { readyState: 'loading', createElement: () => ({ getContext: () => null, style: {}, setAttribute: noop, classList: { add: noop, remove: noop }, innerHTML: '', content: { firstElementChild: null }, querySelector: () => null, querySelectorAll: () => [], appendChild: noop }), addEventListener: noop, documentElement: { style: { setProperty: noop }, dataset: {} }, body: { style: {} }, title: '', hidden: false, querySelector: () => null, querySelectorAll: () => [] },
  window: { addEventListener: noop, innerWidth: 1280, innerHeight: 800, matchMedia: () => ({ matches: false }), localStorage: null, scrollY: 0, scrollTo: noop },
  navigator: { userAgent: 'harness', clipboard: null, language: 'en' }, location: { hash: '#/', hostname: 'local', href: 'file:///local' }, history: { replaceState: noop }, atob, btoa, URL, Blob, FileReader: class { readAsDataURL() {} }, Image: class {}, IntersectionObserver: class { observe() {} unobserve() {} }, ResizeObserver: class { observe() {} }, BroadcastChannel: class { postMessage() {} },
};
ctx.addEventListener = noop; ctx.removeEventListener = noop; ctx.dispatchEvent = noop;
ctx.window = ctx; // scripts attach to window.* (IRL namespace) — keep one global object
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of (fs.existsSync(INJECT) ? [INJECT] : []).concat(process.argv.slice(2))) {
  try { vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f }); console.log('loaded', f); }
  catch (e) { console.log('FAILED', f, e.message, e.stack.split('\n').slice(0, 3).join(' | ')); process.exit(1); }
}
const U = ctx.IRL && ctx.IRL.util;
if (U && process.env.SHOW_HELPERS) {
  const iso = new Date(Date.now() - 3 * 86400000).toISOString();
  console.log(JSON.stringify({ fmtDate: U.fmtDate(iso), fmtDateTime: U.fmtDateTime(iso), fmtTime: '11:00 -> ' + U.fmtTime('11:00'), fromNow: U.fromNow(iso), money: [U.money(123456.5), U.money(0), U.money(2500000)], num: [U.num(1234), U.num(2500000)], pct: U.pct(3, 7), truncate: U.truncate('abcdefghij', 5), initials: U.initials('Kiran Deshmukh'), param: U.param({ a: 1, b: 'x y' }), words: U.words('The water-sensor kit, for villages!'), dateInput: U.dateInput(), sleep: typeof U.sleep, debounce: typeof U.debounce }));
}
if (process.env.EVAL) { try { console.log(String(vm.runInContext(process.env.EVAL, ctx))); } catch (e) { console.log('EVAL FAILED', e.name + ': ' + e.message + '\n' + e.stack.split('\n').slice(0, 7).join('\n')); } }

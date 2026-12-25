// Bisects which item of the UI.kv([...]) call on a given line breaks parsing.
// Usage: node scripts/bisect_line.mjs <file.js> <lineNumber(1-based)>
import fs from 'node:fs';

const [file, lnArg] = process.argv.slice(2);
const lines = fs.readFileSync(file, 'utf-8').split('\n');
const line = lines[Number(lnArg) - 1];
const start = line.indexOf('UI.kv(');
if (start < 0) { console.log('no kv call found'); process.exit(1); }
// find the matching close paren for UI.kv(
let depth = 0, end = -1, str = null, tpl = 0;
for (let i = start + 5; i < line.length; i++) {
  const c = line[i];
  if (str) { if (c === '\\') { i++; continue; } if (c === str) str = null; continue; }
  if (tpl) { if (c === '\\') { i++; continue; } if (c === '`') tpl = 0; continue; }
  if (c === "'" || c === '"') { str = c; continue; }
  if (c === '`') { tpl = 1; continue; }
  if (c === '(') depth++;
  if (c === ')') { depth--; if (depth === 0) { end = i; break; } }
}
if (end < 0) { console.log('kv call never closes on this line'); process.exit(1); }
let inner = line.slice(start + 6, end); // inside kv( ... )
if (inner.startsWith('[')) inner = inner.slice(1, inner.endsWith(']') ? inner.length - 1 : inner.length);
// split top-level items on commas (depth-aware)
const items = [];
depth = 0; let cur = ''; str = null; tpl = 0;
for (let i = 0; i < inner.length; i++) {
  const c = inner[i];
  if (str) { cur += c; if (c === str) str = null; continue; }
  if (tpl) { cur += c; if (c === '`') tpl = 0; continue; }
  if (c === "'" || c === '"') { str = c; cur += c; continue; }
  if (c === '`') { tpl = 1; cur += c; continue; }
  if ('([{'.includes(c)) depth++;
  if (')]}'.includes(c)) depth--;
  if (c === ',' && depth === 0) { items.push(cur); cur = ''; continue; }
  cur += c;
}
if (cur.trim()) items.push(cur);
console.log('items:', items.length, '| kv call closes at col', end + 1);
for (let k = 1; k <= items.length; k++) {
  const src = 'const esc=1,UI={kv:1,fmtBytes:1},d={},PG={userName:1},project={};\nconst x = UI.kv([' + items.slice(0, k).join(',') + ']);';
  try { new Function(src); console.log(k, 'OK  ·', items[k - 1].slice(0, 60)); }
  catch (e) { console.log(k, 'FAIL', e.message, '·', items[k - 1].slice(0, 110)); }
}

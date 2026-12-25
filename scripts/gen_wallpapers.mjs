// Generates the IRL category wallpaper set with the z-ai-web-dev-sdk image API.
// Usage: node scripts/gen_wallpapers.mjs            (resumable: skips files that already exist)
//        node scripts/gen_wallpapers.mjs --only water,energy
// The SDK is imported from its global install (the CLI only exposes smaller sizes).
import ZAI from '/home/z/.bun/install/global/node_modules/z-ai-web-dev-sdk/dist/index.js';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = '/home/z/my-project';
const RAW = path.join(ROOT, 'assets', 'wallpapers_raw');
const LOG = path.join(ROOT, 'assets', 'gen_log.jsonl');
const SIZES = { desktop: '1920x1088', mobile: '1088x1920' };
const CONCURRENCY = 3;

const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'wallpaper_prompts.json'), 'utf8'));
const only = (process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null);
fs.mkdirSync(RAW, { recursive: true });

const log = (obj) => fs.appendFileSync(LOG, JSON.stringify({ ...obj, at: new Date().toISOString() }) + '\n');

// The API returns JPEG (ff d8 ff) or PNG (89 50 4e 47) bytes; both are accepted.
function isImage(file) {
  if (!fs.existsSync(file) || fs.statSync(file).size < 20000) return false;
  const head = fs.readFileSync(file).subarray(0, 4).toString('hex');
  return head.startsWith('ffd8ff') || head.startsWith('89504e47');
}

async function generateOne(client, theme, variant) {
  const file = path.join(RAW, `${theme}_${variant}.jpg`);
  if (isImage(file)) { console.log(`skip (exists) ${theme}_${variant}`); return { theme, variant, status: 'exists' }; }
  const prompt = `${cfg.themes[theme]}. ${variant === 'desktop' ? cfg.style_suffix : cfg.mobile_suffix}`;
  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const t0 = Date.now();
      const res = await client.images.generations.create({ prompt, size: SIZES[variant] });
      const b64 = res?.data?.[0]?.base64;
      if (!b64) throw new Error('no base64 in response');
      fs.writeFileSync(file, Buffer.from(b64, 'base64'));
      if (!isImage(file)) throw new Error('written file is not a valid image');
      const out = { theme, variant, status: 'ok', bytes: fs.statSync(file).size, seconds: Math.round((Date.now() - t0) / 1000), attempt };
      console.log(`ok ${theme}_${variant} ${(out.bytes / 1024).toFixed(0)}KB ${out.seconds}s`);
      log(out);
      return out;
    } catch (e) {
      const msg = String(e?.message || e).slice(0, 300);
      console.log(`fail ${theme}_${variant} attempt ${attempt}: ${msg}`);
      log({ theme, variant, status: 'error', attempt, msg });
      await sleep(4000 * attempt);
    }
  }
  return { theme, variant, status: 'failed' };
}

const client = await ZAI.create();
const jobs = [];
for (const theme of Object.keys(cfg.themes)) {
  if (only && !only.includes(theme)) continue;
  for (const variant of Object.keys(SIZES)) jobs.push([theme, variant]);
}
const results = [];
let cursor = 0;
async function worker() {
  while (cursor < jobs.length) {
    const [theme, variant] = jobs[cursor++];
    results.push(await generateOne(client, theme, variant));
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));
const failed = results.filter((r) => r.status === 'failed');
console.log(`DONE ok=${results.filter((r) => r.status === 'ok').length} exists=${results.filter((r) => r.status === 'exists').length} failed=${failed.length}`);
process.exit(failed.length ? 1 : 0);

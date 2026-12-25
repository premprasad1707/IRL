// Quality gate for the generated wallpaper set.
//  1) programmatic checks (PIL + numpy): real image, expected size, not blank/flat (std-dev, unique colours), brightness
//  2) vision check (z-ai-web-dev-sdk createVision): subject fit, text/watermark, defects, quality 1-10
// Incremental: entries whose file is unchanged (mtime) and already reviewed are skipped.
// Usage: node scripts/check_wallpapers.mjs [--force]
import ZAI from '/home/z/.bun/install/global/node_modules/z-ai-web-dev-sdk/dist/index.js';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = '/home/z/my-project';
const DIR = path.join(ROOT, 'assets', 'wallpapers_raw');
const REPORT = path.join(ROOT, 'assets', 'wallpaper_report.json');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets', 'wallpaper_prompts.json'), 'utf8'));
const force = process.argv.includes('--force');
const EXPECTED = { default: 'a futuristic scientific research campus / laboratory with glowing data visuals', environment: 'green forest, mountains, trees, reforestation', water: 'rivers, waterfalls, a lake or clean water', 'air-pollution': 'clean blue sky above a green city', agriculture: 'green farm fields and crops', wildlife: 'a wild animal in its forest habitat', energy: 'solar panels and/or wind turbines', transportation: 'vehicles, roads or a metro train in a city', 'waste-management': 'a recycling facility or sorted waste', healthcare: 'a medical laboratory, vials or microscope', education: 'a classroom, students with tablets or a lab', 'rural-development': 'an Indian village with fields and houses', 'smart-cities': 'a futuristic city skyline at night with lights', 'food-security': 'a wheat or grain field with silos', 'public-safety': 'a disaster rescue team or emergency response', 'other': 'an abstract network of glowing connected nodes / world map', 'climate-change': 'Earth from space or glaciers' };

// ---- programmatic checks (run in a subprocess because it needs numpy) ----
const py = spawnSync('python3', ['-I', '-c', `
import os, json
from PIL import Image
import numpy as np
out = {}
for f in sorted(os.listdir('${DIR}')):
    p = os.path.join('${DIR}', f)
    try:
        im = Image.open(p); im.load()
        a = np.asarray(im.convert('RGB'))
        if a.shape[0] > 400:
            a = a[::4, ::4]
        a32 = a.astype(np.int32)
        h, w, _ = a32.shape
        gray = a32.mean(axis=2)
        sample = a32[::8, ::8].reshape(-1, 3)
        cols = int(len({(int(r) >> 3, int(g) >> 3, int(b) >> 3) for r, g, b in sample}))
        out[f] = dict(size=list(im.size), fmt=im.format, kb=os.path.getsize(p) // 1024, mtime=os.path.getmtime(p),
                      std=round(float(gray.std()), 1), mean=round(float(gray.mean()), 1), colors=cols,
                      top_mean=round(float(gray[: h // 3].mean()), 1),
                      ok=bool(gray.std() > 18 and cols > 400))
    except Exception as e:
        out[f] = dict(error=str(e), ok=False)
print(json.dumps(out))
`], { encoding: 'utf8' });
if (py.status !== 0) { console.error(py.stderr); process.exit(1); }
const stats = JSON.parse(py.stdout);

const thumbDir = path.join(ROOT, 'assets', '_vthumb'); fs.mkdirSync(thumbDir, { recursive: true });

// ---- vision checks (sequential, gentle pacing: the API throttles bursts) ----
const previous = fs.existsSync(REPORT) ? JSON.parse(fs.readFileSync(REPORT, 'utf8')) : {};
const verdict = {};
const need = [];
for (const theme of Object.keys(cfg.themes)) for (const variant of ['desktop', 'mobile']) {
  const key = `${theme}_${variant}`; const st = stats[`${key}.jpg`] || {};
  const prev = previous[key];
  const fresh = prev && prev.review && !prev.review.startsWith('API request') && prev.mtime === st.mtime;
  if (fresh && !force) {
    verdict[key] = { ...prev, programmatic_ok: !!st.ok, stats: st };
    verdict[key].pass = !!(st.ok && prev.fit && prev.no_text && prev.no_defects && prev.quality >= 6);
    continue;
  }
  need.push({ theme, variant, key, st });
}
console.log(`programmatic ok ${Object.values(stats).filter((s) => s.ok).length}/${Object.keys(stats).length}; vision pending ${need.length}`);

const client = need.length ? await ZAI.create() : null;
for (const { theme, variant, key, st } of need) {
  const src = path.join(DIR, `${key}.jpg`); const dst = path.join(thumbDir, `${key}.jpg`);
  let review = '', model = '';
  try {
    spawnSync('python3', ['-I', '-c', `from PIL import Image; im=Image.open(r'${src}'); im.thumbnail((640,640)); im.convert('RGB').save(r'${dst}', quality=72)`]);
    const b64 = fs.readFileSync(dst).toString('base64');
    const prompt = `You are reviewing a background wallpaper for the "${theme}" section of an innovation platform. The intended subject is: ${EXPECTED[theme]}. This is the ${variant === 'desktop' ? 'wide desktop' : 'tall mobile'} version. Answer in exactly 5 short lines:\n1) What the image shows.\n2) FIT: yes/no - does it clearly match the intended subject?\n3) TEXT: yes/no - any visible text, letters, logos or watermarks?\n4) DEFECTS: yes/no - any distortion, deformed objects, or garbled areas?\n5) QUALITY: a number 1-10 for visual quality as a background photo.`;
    for (let attempt = 1; attempt <= 4 && !review; attempt++) {
      try {
        const res = await client.chat.completions.createVision({ messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } }] }], thinking: { type: 'disabled' } });
        review = res.choices[0]?.message?.content || ''; model = res.model;
      } catch (e) { console.log(`vision ${key} attempt ${attempt}: ${String(e.message).slice(0, 100)}`); await sleep(15000 * attempt); }
    }
  } catch (e) { review = `API request failed: ${String(e.message).slice(0, 200)}`; }
  const fit = /FIT:\s*yes/i.test(review); const noText = /TEXT:\s*no/i.test(review); const noDefect = /DEFECTS:\s*no/i.test(review);
  const quality = Number((review.match(/QUALITY:\s*(?:a number\s*)?(\d+)/i) || [])[1] || 0);
  verdict[key] = { programmatic_ok: !!st.ok, fit, no_text: noText, no_defects: noDefect, quality, pass: !!(st.ok && fit && noText && noDefect && quality >= 6), stats: st, mtime: st.mtime, review, model };
  console.log(`${key.padEnd(24)} ${verdict[key].pass ? 'PASS' : 'FAIL'} size=${(st.size || []).join('x')} std=${st.std} colors=${st.colors} lum=${st.mean} top=${st.top_mean} fit=${fit} text=${!noText} defects=${!noDefect} q=${quality}`);
  fs.writeFileSync(REPORT, JSON.stringify(verdict, null, 2));
  await sleep(4000);
}
fs.writeFileSync(REPORT, JSON.stringify(verdict, null, 2));
console.log('TOTAL PASS', Object.values(verdict).filter((v) => v.pass).length, '/', Object.keys(cfg.themes).length * 2);

// Vision review of selected wallpaper files (used for entries the main checker could not review because of API rate limits).
// Usage: node scripts/vision_review.mjs default_mobile other_mobile
import ZAI from '/home/z/.bun/install/global/node_modules/z-ai-web-dev-sdk/dist/index.js';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';

const ROOT = '/home/z/my-project';
const DIR = path.join(ROOT, 'assets', 'wallpapers_raw');
const REPORT = path.join(ROOT, 'assets', 'wallpaper_report.json');
const EXPECTED = { default: 'a futuristic scientific research campus / laboratory with glowing data visuals', 'other': 'an abstract network of glowing connected nodes / world map', 'rural-development': 'an Indian village with fields and houses', 'public-safety': 'a disaster rescue team or emergency response' };
const report = JSON.parse(fs.readFileSync(REPORT, 'utf8'));
const client = await ZAI.create();
for (const key of process.argv.slice(2)) {
  const theme = key.replace(/_(desktop|mobile)$/, ''); const variant = key.endsWith('_mobile') ? 'mobile' : 'desktop';
  const src = path.join(DIR, `${key}.jpg`); const dst = path.join(ROOT, 'assets', '_vthumb', `${key}.jpg`);
  spawnSync('python3', ['-I', '-c', `from PIL import Image; im=Image.open(r'${src}'); im.thumbnail((640,640)); im.convert('RGB').save(r'${dst}', quality=72)`]);
  const b64 = fs.readFileSync(dst).toString('base64');
  const prompt = `You are reviewing a background wallpaper for the "${theme}" section of an innovation platform. The intended subject is: ${EXPECTED[theme] || 'its category'}. This is the ${variant === 'desktop' ? 'wide desktop' : 'tall mobile'} version. Answer in exactly 5 short lines:\n1) What the image shows.\n2) FIT: yes/no - does it clearly match the intended subject?\n3) TEXT: yes/no - any visible text, letters, logos or watermarks?\n4) DEFECTS: yes/no - any distortion, deformed objects, or garbled areas?\n5) QUALITY: a number 1-10 for visual quality as a background photo.`;
  let review = '';
  for (let attempt = 1; attempt <= 6 && !review; attempt++) {
    try {
      const res = await client.chat.completions.createVision({ messages: [{ role: 'user', content: [{ type: 'text', text: prompt }, { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${b64}` } }] }], thinking: { type: 'disabled' } });
      review = res.choices[0]?.message?.content || '';
    } catch (e) { console.log(`${key} attempt ${attempt}: ${String(e.message).slice(0, 80)}`); await sleep(30000); }
  }
  if (!review) { console.log(`${key}: no review (API rate limit)`); continue; }
  const fit = /FIT:\s*yes/i.test(review), noText = /TEXT:\s*no/i.test(review), noDefect = /DEFECTS:\s*no/i.test(review);
  const quality = Number((review.match(/QUALITY:\s*(?:a number\s*)?(\d+)/i) || [])[1] || 0);
  const v = report[key] || {}; Object.assign(v, { fit, no_text: noText, no_defects: noDefect, quality, mtime: fs.statSync(src).mtimeMs, review, pass: !!(v.programmatic_ok && fit && noText && noDefect && quality >= 6) });
  report[key] = v; fs.writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(`${key}: fit=${fit} text=${!noText} defects=${!noDefect} q=${quality}\n${review}\n`);
  await sleep(8000);
}

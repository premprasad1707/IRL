// Verifies the app's password hashing / HMAC code (WebCrypto path and pure-JS fallback) against Python hashlib.
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const code = fs.readFileSync(path.join(ROOT, 'src', 'irl', '10a_core.js'), 'utf8');
const PY = process.platform === 'win32' ? 'python' : 'python3';
const salt = '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08'.slice(0, 32);
const pw = 'Demo@123';
const iter = 20000;
const py = spawnSync(PY, ['-c', `import hashlib;print(hashlib.pbkdf2_hmac('sha256',b'${pw}',bytes.fromhex('${salt}'),${iter},dklen=32).hex());print(hashlib.sha256(b'hello').hexdigest());print(hashlib.new('sha256', (b'key'+b'\\x36'*61)[:64] ) ) .hexdigest()`], { encoding: 'utf8' }).stdout.trim().split('\n').map((s) => s.trim());
const pyPbk = py[0], pySha = py[1];

const realCrypto = globalThis.crypto;
const noop = () => {};
function makeCrypto(withSubtle) {
  // Run inside the Node global so TextEncoder / DataView / atob exist, with the browser objects stubbed.
  Object.defineProperty(globalThis, 'crypto', { value: withSubtle ? realCrypto : { getRandomValues: realCrypto.getRandomValues.bind(realCrypto) }, configurable: true, writable: true });
  globalThis.window = globalThis;
  globalThis.document = { createElement: () => ({ style: {}, remove: noop }), addEventListener: noop, getElementById: () => null };
  globalThis.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
  const IRLBox = vm.runInThisContext('(function(){' + code + '\n;return IRL;})()');
  return { IRL: IRLBox };
}

for (const withSubtle of [true, false]) {
  const box = makeCrypto(withSubtle);
  const C = box.IRL.crypto;
  const pbk = await C.pbkdf2Hex(pw, salt, iter);
  const sha = await C.sha256Hex('hello');
  const mac = await C.hmacHex('key', 'The quick brown fox jumps over the lazy dog');
  const pyMac = ((r) => r.status === 0 ? r.stdout.trim() : (console.error(r.stderr), ''))(spawnSync(PY, ['-c', 'import hmac,hashlib;print(hmac.new(b"key",b"The quick brown fox jumps over the lazy dog",hashlib.sha256).hexdigest())'], { encoding: 'utf8' }));
  const longMac = await C.hmacHex('k'.repeat(100), 'msg');
  const pyLong = spawnSync(PY, ['-c', 'import hmac,hashlib;print(hmac.new(b"k"*100,b"msg",hashlib.sha256).hexdigest())'], { encoding: 'utf8' }).stdout.trim();
  const ok = pbk === pyPbk && sha === pySha && mac === pyMac && longMac === pyLong && C.hasSubtle === withSubtle;
  console.log((withSubtle ? 'webcrypto' : 'js-fallback') + ': pbkdf2 ' + (pbk === pyPbk) + ' sha256 ' + (sha === pySha) + ' hmac ' + (mac === pyMac) + ' hmac-longkey ' + (longMac === pyLong) + ' => ' + (ok ? 'PASS' : 'FAIL'));
  if (!ok) { process.exitCode = 1; console.log('  got', mac, 'want', pyMac, '| long', longMac, pyLong); }
}

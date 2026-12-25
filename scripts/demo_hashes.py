# Computes the PBKDF2-HMAC-SHA256 hashes for the demo accounts (same parameters as the app: 120000 iterations,
# 32 bytes, SHA-256). The result is written to assets/demo_hash.json and injected into the build so the seed data
# is created synchronously in the browser.
import hashlib, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALT = '3f9a1c7d2e8b4a60c1d2e3f405162738'


def derive(password):
    return hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), bytes.fromhex(SALT), 120000).hex()


out = {'salt': SALT, 'iterations': 120000, 'admin': derive('Admin@123'), 'demo': derive('Demo@123')}
with open(os.path.join(ROOT, 'assets', 'demo_hash.json'), 'w') as f:
    json.dump(out, f, indent=1)
print(json.dumps(out, indent=1))

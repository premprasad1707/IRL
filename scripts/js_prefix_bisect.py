# Bisects a dense JS file: parses growing prefixes, closing the open brackets in reverse order (";}" for blocks).
# Prints the first line whose prefix cannot be parsed. Usage: python3 -I scripts/js_prefix_bisect.py file.js
import subprocess, sys, tempfile, os

PAIRS = {')': '(', ']': '[', '}': '{'}
MATCH = {'(': ')', '[': ']', '{': '}'}


def scan(lines):
    """Open-bracket stack after scanning lines; skips strings, templates and comments."""
    mode = ['code']; stack = []; expr_depth = []
    for line in lines:
        i, n = 0, len(line)
        while i < n:
            c = line[i]; top = mode[-1]
            if top == 'code':
                if c == '/' and i + 1 < n and line[i + 1] == '/':
                    break
                if c == '/' and i + 1 < n and line[i + 1] == '*':
                    mode.append('block'); i += 1
                elif c == "'":
                    mode.append('sq')
                elif c == '"':
                    mode.append('dq')
                elif c == '`':
                    mode.append('tpl')
                elif c in '([{':
                    stack.append(c)
                elif c in ')]}':
                    if stack and stack[-1] == PAIRS[c]:
                        stack.pop()
                    else:
                        stack.append('!' + c)
            elif top == 'block':
                if c == '*' and i + 1 < n and line[i + 1] == '/':
                    mode.pop(); i += 1
            elif top in ('sq', 'dq'):
                if c == '\\':
                    i += 1
                elif (top == 'sq' and c == "'") or (top == 'dq' and c == '"'):
                    mode.pop()
            elif top == 'tpl':
                if c == '\\':
                    i += 1
                elif c == '`':
                    mode.pop()
                elif c == '$' and i + 1 < n and line[i + 1] == '{':
                    mode.append('expr'); expr_depth.append(len(stack)); stack.append('{'); i += 1
            elif top == 'expr':
                if c in '([{':
                    stack.append(c)
                elif c in ')]}':
                    if stack and stack[-1] == PAIRS[c]:
                        stack.pop()
                        if len(stack) == expr_depth[-1]:
                            expr_depth.pop(); mode.pop()
            i += 1
    return stack, mode


def run(src):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
        f.write(src); path = f.name
    r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
    os.unlink(path)
    return r.returncode == 0, (r.stderr or '').strip().split('\n')[-1][:140]


def closers(stack, mode):
    if any(s.startswith('!') for s in stack) or len(mode) > 1:
        return []
    plain = ''.join(MATCH[s] for s in reversed(stack))
    withsemi = ''.join((';' if s == '{' else '') + MATCH[s] for s in reversed(stack))
    out = {plain + ';', plain, withsemi + ';', withsemi}
    # variant: the last closed bracket needs no trailing ";"
    if withsemi.endswith(';'):
        out.add(withsemi[:-1])
    return sorted(out)


def main(path):
    lines = open(path, encoding='utf-8').read().split('\n')
    for k in range(1, len(lines) + 1):
        line = lines[k - 1].rstrip()
        if not line.endswith((';', '}),', '});', ']),', '],', '}),', '),')):
            continue
        stack, mode = scan(lines[:k])
        cands = closers(stack, mode)
        if not cands:
            continue
        results = [run('\n'.join(lines[:k]) + '\n' + c) for c in cands]
        if not any(r[0] for r in results):
            print('first prefix that cannot be parsed:', k); print(line[:300])
            for c, r in zip(cands, results):
                print('   closer', repr(c), '->', r[1])
            return 1
    print('all checked prefixes parse'); return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))

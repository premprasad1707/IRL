# Locates the first line that breaks JS syntax in a dense file by checking growing prefixes with auto-closing brackets.
# Usage: python3 -I scripts/js_find_error.py file.js
import subprocess, sys, tempfile, os

PAIRS = {')': '(', ']': '[', '}': '{'}


def scan(lines):
    """Return (stack, modes) after scanning lines with a small lexer that skips strings, templates and comments."""
    mode = ['code']
    stack = []
    expr_depth = []
    for line in lines:
        i, n = 0, len(line)
        while i < n:
            c = line[i]
            top = mode[-1]
            if top == 'code':
                if c == '/' and i + 1 < n and line[i + 1] == '/':
                    break
                if c == '/' and i + 1 < n and line[i + 1] == '*':
                    mode.append('block')
                    i += 1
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
    return stack, mode


def check(src):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
        f.write(src); path = f.name
    r = subprocess.run(['node', '--check', path], capture_output=True, text=True)
    os.unlink(path)
    return r.returncode == 0, (r.stderr or '').split('\n')[-2:]


def main(path):
    lines = open(path, encoding='utf-8').read().split('\n')
    bad = None
    for k in range(1, len(lines) + 1):
        line = lines[k - 1].rstrip()
        if not (line.endswith(';') or line.endswith('},') or line.endswith(')') or line.endswith(']') or line.endswith('}')):
            continue
        stack, mode = scan(lines[:k])
        if any(s.startswith('!') for s in stack) or len(mode) > 1:
            continue
        closing = ''.join({'(': ')', '[': ']', '{': '}'}.get(s, '') for s in reversed(stack) if s in '([{')
        ok, err = check('\n'.join(lines[:k]) + '\n' + closing + ';')
        if not ok:
            bad = k
            print(f'first failing prefix ends at line {k}: {line[:160]}')
            print('   ', err)
            break
    if not bad:
        print('no failing prefix found')


if __name__ == '__main__':
    main(sys.argv[1])

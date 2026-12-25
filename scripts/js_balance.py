# Bracket-depth checker for dense JS: a tiny lexer that understands nested template literals.
# Usage: python3 -I scripts/js_balance.py file.js   (prints the first line whose depth goes wrong)
import sys, re


def check(path):
    src = open(path).read().split('\n')
    depth = 0
    for n, line in enumerate(src, 1):
        d = depth_of(line)
        depth += d
        if depth < 0:
            print(f'line {n}: depth went negative ({depth})')
            return 1
    print('final depth', depth)
    return 0 if depth == 0 else 1


def depth_of(s):
    """Net bracket depth of a line, skipping strings, template literal text and comments."""
    total = 0
    i, n = 0, len(s)
    mode = ['code']  # stack of modes: code, sq, dq, tpl, expr (expression inside ${...})
    expr_depth = []

    def code_char(c):
        nonlocal total
        if c in '([{':
            total += 1
        elif c in ')]}':
            total -= 1

    while i < n:
        c = s[i]
        top = mode[-1]
        if top == 'code':
            if c == '/' and i + 1 < n and s[i + 1] == '/':
                break
            if c == "'":
                mode.append('sq')
            elif c == '"':
                mode.append('dq')
            elif c == '`':
                mode.append('tpl')
            else:
                code_char(c)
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
            elif c == '$' and i + 1 < n and s[i + 1] == '{':
                mode.append('expr')
                expr_depth.append(0)
                i += 1
        elif top == 'expr':
            if c == '{':
                expr_depth[-1] += 1
                code_char(c)
            elif c == '}':
                if expr_depth[-1] == 0:
                    mode.pop()
                    expr_depth.pop()
                else:
                    expr_depth[-1] -= 1
                    code_char(c)
            elif c == "'":
                mode.append('sq')
            elif c == '"':
                mode.append('dq')
            elif c == '`':
                mode.append('tpl')
            elif c == '/' and i + 1 < n and s[i + 1] == '/':
                break
            else:
                code_char(c)
        i += 1
    return total


if __name__ == '__main__':
    sys.exit(check(sys.argv[1]))

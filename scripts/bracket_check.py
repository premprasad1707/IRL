# Finds the first unbalanced bracket in a JS file, honouring strings, template literals and comments.
# Usage: python3 -I scripts/bracket_check.py <file.js>
import sys

path = sys.argv[1]
src = open(path, encoding='utf-8').read()
stack = []
line = 1
col = 0
i = 0
n = len(src)
mode = None          # None | 'line-comment' | 'block-comment' | 'string' | 'template'
template_stack = []  # for ${ } depth inside templates
while i < n:
    c = src[i]
    nxt = src[i + 1] if i + 1 < n else ''
    if c == '\n':
        line += 1
        col = 0
        if mode == 'line-comment':
            mode = None
        i += 1
        continue
    col += 1
    if mode == 'line-comment':
        i += 1
        continue
    if mode == 'block-comment':
        if c == '*' and nxt == '/':
            mode = None
            i += 2
            continue
        i += 1
        continue
    if mode == 'string':
        if c == '\\':
            i += 2
            continue
        if c == "'":
            mode = None
        i += 1
        continue
    if mode == 'template':
        if c == '\\':
            i += 2
            continue
        if c == '$' and nxt == '{':
            template_stack.append('}')
            stack.append(('interp', line, col))
            mode = None
            i += 2
            continue
        if c == '`':
            mode = None
        i += 1
        continue
    # code mode
    if c == '/' and nxt == '/':
        mode = 'line-comment'
        i += 2
        continue
    if c == '/' and nxt == '*':
        mode = 'block-comment'
        i += 2
        continue
    if c == "'":
        mode = 'string'
        i += 1
        continue
    if c == '`':
        mode = 'template'
        i += 1
        continue
    if c in '([{':
        stack.append((c, line, col))
        i += 1
        continue
    if c in ')]}':
        if not stack:
            print(f'UNMATCHED {c} at line {line} col {col} — stack empty')
            sys.exit(1)
        top = stack.pop()
        pairs = {'(': ')', '[': ']', '{': '}'}
        if top[0] == 'interp':
            stack.append(top)
            if c != '}':
                print(f'MISMATCH {c} at line {line} col {col} — template ${{ still open from line {top[1]} col {top[2]}}}')
                sys.exit(1)
            stack.pop()
            if template_stack and template_stack[-1] == '}':
                template_stack.pop()
            mode = 'template'
            i += 1
            continue
        if pairs[top[0]] != c:
            print(f'MISMATCH {c} at line {line} col {col} — opened {top[0]} at line {top[1]} col {top[2]}')
            sys.exit(1)
        i += 1
        continue
    i += 1
if stack:
    print('UNCLOSED at EOF:')
    for s in stack[-8:]:
        print('  ', s)
else:
    print('BALANCED')

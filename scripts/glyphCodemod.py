#!/usr/bin/env python3
"""Typed marks -> registry glyphs, as a codemod (idempotent). Run from the repo root, after merges:
   python3 scripts/glyphCodemod.py
Swaps a typed › ✓ ▾ × ✕ ‹ ↗ in rendered JSX for <Glyph name=… /> (hostv2/src/glyphs.jsx). Skips files other
sessions own (invite, send sheet, shopping) and anything inside comments. Prints counts per kind."""
import re, glob, sys, collections
SKIP = re.compile(r'Invite|SendSheet|Shop')
G = lambda name, size, cls='', extra='': '<Glyph name="%s"%s size={%d}%s%s />' % (name, extra, size, ' className="%s"' % cls if cls else '', '')
counts = collections.Counter()
def sub(pat, fn, s, kind):
    def r(m):
        counts[kind] += 1
        return fn(m)
    return re.sub(pat, r, s)
def cls_of(m, i):
    return m.group(i) or ''
for f in sorted(glob.glob('hostv2/src/*.jsx')):
    if SKIP.search(f.split('/')[-1]): continue
    s = o = open(f).read()
    # <span className="X" aria-hidden="true" style={{..}}>MARK</span>
    span = r'<span(?: className="([^"]*)")?(?: aria-hidden="true")?(?: className="([^"]*)")?(?: style=\{\{[^}]*\}\})?>%s</span>'
    def mk(name, size, back=False):
        def fn(m):
            c = m.group(1) or m.group(2) or ''
            style = re.search(r' style=\{\{[^}]*\}\}', m.group(0))
            return '<Glyph name="%s"%s size={%d}%s%s />' % (name, ' back' if back else '', size, ' className="%s"' % c if c else '', style.group(0) if style else '')
        return fn
    for ch, name, size, back, kind in [('›', 'chevron', 12, False, 'chevron'), ('→', 'chevron', 12, False, 'arrow'), ('‹', 'chevron', 12, True, 'back'),
                                       ('✓', 'tick', 12, False, 'tick'), ('▾', 'caret', 12, False, 'caret'), ('▸', 'chevron', 12, False, 'chevron')]:
        s = sub(span % ch, mk(name, size, back), s, kind)
    # buttons that are only a close mark
    s = sub(r'>\s*[×✕]\s*</button>', lambda m: '><Glyph name="close" size={16} /></button>', s, 'close')
    # "Label ↗" at the end of a link or line
    s = sub(r'([A-Za-z\'’)}\w]) ↗(</a>|\n)', lambda m: m.group(1) + ' <Glyph name="external" size={12} />' + m.group(2), s, 'external')
    if s != o:
        if not re.search(r"import\s*\{[^}]*\bGlyph\b[^}]*\}\s*from\s*'\./glyphs(?:\.jsx)?'", s):
            idx = [m.end() for m in re.finditer(r"^import (?:[^\n{]*|\{[^\n}]*\}[^\n]*) from '[^']+';\n|^import '[^']+';\n", s, re.M)]
            s = s[:idx[-1]] + "import { Glyph } from './glyphs';\n" + s[idx[-1]:]
        open(f, 'w').write(s)
print('glyphCodemod:', dict(counts))

# Which playbook task labels would the Next-step hero show whole as its title?
# Mirrors HostShellV2.jsx splitTask: /^(.{3,58}?)(:| — |; | \()(.*)$/ ; no match => the whole label is the lead.
import re, glob, sys
rx = re.compile(r"^(.{3,58}?)(:| — |; | \()(.*)$")
lab = re.compile(r"\blabel:\s*'((?:[^'\\]|\\.)*)'")
rows = []
for f in sorted(glob.glob('src/lib/playbooks/**/*.js', recursive=True)):
    if '__tests__' in f: continue
    for i, line in enumerate(open(f, encoding='utf8'), 1):
        if "id: '" not in line: continue
        m = lab.search(line)
        if not m: continue
        s = m.group(1).replace("\\'", "'").strip()
        lead = s if not rx.match(s) else rx.match(s).group(1)
        if len(lead) > 90:
            rows.append((len(lead), f, i, s[:80]))
rows.sort(reverse=True)
print(len(rows), 'task labels whose title (lead) is over 90 characters')
for r in rows[:12]: print(r)

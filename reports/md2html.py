import re, sys, html

src = open(sys.argv[1], encoding='utf-8').read()
out_pdf = sys.argv[2] if len(sys.argv) > 2 else '/downloads/report.html'

def inline(t):
    t = html.escape(t)
    t = re.sub(r'`([^`]+)`', r'<code>\1</code>', t)
    t = re.sub(r'\*\*([^*]+)\*\*', r'<strong>\1</strong>', t)
    return t

lines = src.split('\n')
body = []
i = 0
in_code = False
while i < len(lines):
    ln = lines[i]
    if ln.startswith('```'):
        if in_code:
            body.append('</pre>')
            in_code = False
        else:
            body.append('<pre>')
            in_code = True
        i += 1
        continue
    if in_code:
        body.append(html.escape(ln))
        i += 1
        continue
    if ln.startswith('|') and i + 1 < len(lines) and re.match(r'^\|[\s:\-|]+\|$', lines[i + 1].strip()):
        head = [c.strip() for c in ln.strip().strip('|').split('|')]
        body.append('<table><thead><tr>' + ''.join('<th>%s</th>' % inline(c) for c in head) + '</tr></thead><tbody>')
        i += 2
        while i < len(lines) and lines[i].startswith('|'):
            cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
            body.append('<tr>' + ''.join('<td>%s</td>' % inline(c) for c in cells) + '</tr>')
            i += 1
        body.append('</tbody></table>')
        continue
    m = re.match(r'^(#{1,4})\s+(.*)$', ln)
    if m:
        lvl = len(m.group(1))
        body.append('<h%d>%s</h%d>' % (lvl, inline(m.group(2)), lvl))
        i += 1
        continue
    m = re.match(r'^(\d+)\.\s+(.*)$', ln)
    if m:
        body.append('<ol>')
        while i < len(lines):
            mm = re.match(r'^(\d+)\.\s+(.*)$', lines[i])
            if not mm:
                break
            body.append('<li>%s</li>' % inline(mm.group(2)))
            i += 1
        body.append('</ol>')
        continue
    m = re.match(r'^[-*]\s+(.*)$', ln)
    if m:
        body.append('<ul>')
        while i < len(lines):
            mm = re.match(r'^[-*]\s+(.*)$', lines[i])
            if not mm:
                break
            body.append('<li>%s</li>' % inline(mm.group(1)))
            i += 1
        body.append('</ul>')
        continue
    if ln.strip() == '':
        i += 1
        continue
    body.append('<p>%s</p>' % inline(ln))
    i += 1

if in_code:
    body.append('</pre>')

css = """
@page { size: A4; margin: 14mm 12mm; }
body { font-family: "Noto Naskh Arabic", "DejaVu Sans", sans-serif; direction: rtl; text-align: right;
       font-size: 10.5pt; line-height: 1.55; color: #1b1b1b; }
h1 { font-size: 20pt; margin: 0 0 10px; color: #111; border-bottom: 2px solid #e2a33c; padding-bottom: 6px; }
h2 { font-size: 13.5pt; margin: 18px 0 6px; color: #8a4b00; }
h3 { font-size: 11.5pt; margin: 14px 0 4px; color: #333; }
h4 { font-size: 10.5pt; margin: 10px 0 3px; color: #444; }
p { margin: 5px 0; }
table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 9pt; }
th, td { border: 1px solid #d8d8d8; padding: 4px 6px; text-align: right; vertical-align: top; }
th { background: #f6efe3; font-weight: 600; }
tr:nth-child(even) td { background: #fbfbfb; }
code { font-family: "DejaVu Sans Mono", monospace; font-size: 8.8pt; background: #f3f3f3; padding: 1px 3px; border-radius: 3px; direction: ltr; display: inline-block; }
pre { background: #f6f6f6; border: 1px solid #e2e2e2; padding: 8px; direction: ltr; text-align: left;
      font-family: "DejaVu Sans Mono", monospace; font-size: 8.5pt; white-space: pre-wrap; }
ul, ol { margin: 5px 18px 8px 0; padding: 0; }
li { margin: 2px 0; }
"""

html_out = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>LOCKER RUN V6</title><style>%s</style></head><body>%s</body></html>' % (css, '\n'.join(body))
open(out_pdf, 'w', encoding='utf-8').write(html_out)
print('wrote', out_pdf, len(html_out), 'bytes')

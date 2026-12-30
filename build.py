"""Copies the game into public/ and adds what the hosted version needs."""
import os, shutil, hashlib, sys
HERE = os.path.dirname(os.path.abspath(__file__)); G = sys.argv[1] if len(sys.argv) > 1 else HERE + '/game'; P = HERE + '/public'
shutil.rmtree(P, ignore_errors=True); shutil.copytree(G, P)
for f in ('host.js', 'qr.js', 'app.webmanifest'): shutil.copy(f'{HERE}/host/{f}', P)
shutil.copytree(HERE + '/host/icons', P + '/icons')
h = hashlib.sha256()
for r, _, fs in sorted(os.walk(P)):
    for f in sorted(fs): h.update(open(os.path.join(r, f), 'rb').read())
open(P + '/sw.js', 'w').write(open(HERE + '/host/sw.js').read().replace('__VER__', h.hexdigest()[:10]))
s = open(P + '/index.html').read()
s = s.replace('<link rel="stylesheet" href="os.css">', '''<meta name="description" content="A browser mystery that plays out on an ordinary office computer, with your own phone as part of the story.">
<meta property="og:title" content="Everything Accounted For"><meta property="og:description" content="It’s your first week at Ostrander Pell. Read closely."><meta property="og:image" content="/thumb.png">
<link rel="manifest" href="/app.webmanifest"><link rel="icon" href="/icons/192.png"><link rel="apple-touch-icon" href="/icons/180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Accounted For"><meta name="theme-color" content="#05070a">
<link rel="stylesheet" href="os.css">''', 1).replace('<script src="os.js"></script>', '<script src="qr.js"></script>\n<script src="host.js"></script>\n<script src="os.js"></script>', 1)
assert 'host.js' in s and 'app.webmanifest' in s
open(P + '/index.html', 'w').write(s); print(sum(len(f) for _, _, f in os.walk(P)), 'files')

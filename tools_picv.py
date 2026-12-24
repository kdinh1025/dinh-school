# Re-run after changing any picture in api/_badges: updates the picture version in app.js
import hashlib, glob, re
h = hashlib.md5()
for f in sorted(glob.glob('api/_badges/*.webp')): h.update(open(f, 'rb').read())
v = h.hexdigest()[:8]
s = open('app.js').read()
s = re.sub(r"const PICV = '[0-9a-f]*';", f"const PICV = '{v}';", s)
open('app.js', 'w').write(s)
print('picture version', v)

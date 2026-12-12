"""Recompute the inline script hash after modifying workbench.html."""
import base64
import hashlib
import re
from pathlib import Path
p = Path(__file__).with_name('workbench.html')
s = p.read_text(encoding='utf-8')
script = s.split('<script>', 1)[1].split('</script>', 1)[0]
hash_value = base64.b64encode(hashlib.sha256(script.encode('utf-8')).digest()).decode('ascii')
s, count = re.subn(r"script-src 'sha256-[^']+'", f"script-src 'sha256-{hash_value}'", s, count=1)
if count != 1:
    raise SystemExit('Expected exactly one CSP script hash')
p.write_text(s, encoding='utf-8')
print('Updated script hash:', hash_value)

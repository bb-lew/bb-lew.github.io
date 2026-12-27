"""Put a fingerprint of each file in its link in index.html, so browsers never mix old and new files."""
import hashlib, re
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent
page = SITE / "index.html"


def link(m):
    return f'{m[1]}{m[2]}?v={hashlib.sha256((SITE / m[2]).read_bytes()).hexdigest()[:8]}"'


old = page.read_text(encoding="utf-8")
new, n = re.subn(r'((?:src|href)=")(style\.css|data\.js|prices\.js|app\.js)(?:\?v=\w+)?"', link, old)
assert n == 4, f"expected 4 links, found {n}"
if new != old:
    page.write_text(new, encoding="utf-8")

"""Arma la página final.

Uso:
  python3 -I build/build.py src build/data.json SALIDA.html build/lessons.json [--web]

--web: versión para un sitio propio (GitHub Pages). Agrega una política de
seguridad de contenido (CSP) estricta con huellas sha256 del script y del
estilo en línea, y quita la etiqueta que solo usa el visor de Claude.
"""
import base64
import hashlib
import re
import sys
from pathlib import Path

args = [a for a in sys.argv[1:] if not a.startswith("--")]
web = "--web" in sys.argv[1:]
src, data, out, lessons = (Path(a) for a in args[:4])
tpl = (src / "template.html").read_text()
eng = (src / "engine.js").read_text()
live = (src / "live.js").read_text()


def safe_json(path):
    # Evita que un "</script>" dentro de los datos cierre el script.
    return path.read_text().replace("<", "\\u003c").replace(">", "\\u003e")


for mark in ("/*__ENGINE__*/", "/*__DATA__*/", "/*__LIVE__*/", "/*__LESSONS__*/"):
    assert tpl.count(mark) == 1, mark
html = (tpl.replace("/*__ENGINE__*/", eng).replace("/*__LIVE__*/", live)
        .replace("/*__DATA__*/", safe_json(data)).replace("/*__LESSONS__*/", safe_json(lessons)))

if web:
    assert html.count('const TARGET = "claude";') == 1
    html = html.replace('const TARGET = "claude";', 'const TARGET = "web";')
    html = re.sub(r'<meta name="claude:search"[^>]*>\n', "", html)
    scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
    styles = re.findall(r"<style>(.*?)</style>", html, re.S)
    assert len(scripts) == 1 and len(styles) == 1
    assert ' style="' not in html, "atributos style en línea romperían la CSP"
    h = lambda t: "'sha256-" + base64.b64encode(hashlib.sha256(t.encode()).digest()).decode() + "'"
    csp = ("default-src 'none'; script-src " + h(scripts[0]) + "; style-src " + h(styles[0]) +
           "; connect-src https://api.geckoterminal.com; img-src 'self' data:; "
           "base-uri 'none'; form-action 'none'; object-src 'none'; upgrade-insecure-requests")
    tag = '<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n'
    assert html.count('<meta charset="utf-8">\n') == 1
    html = html.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + tag, 1)
    for bad in ("innerHTML", "eval(", "document.write", "localStorage", "document.cookie", "new Function"):
        assert bad not in html, bad

out.write_text(html)
print(len(html), "web" if web else "claude")

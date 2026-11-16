#!/usr/bin/env python3
"""Chequeos automáticos para cualquier página web estática: datos sensibles y texto dañado en
payloads/JSON, recursos externos, innerHTML sin escapar y código que sobra.

Uso:
  python check_web.py <carpeta con index.html | archivo .html> [--extra archivo ...] [--external fail|warn]
  python check_web.py --selftest
Sale con código 1 si hay algún FAIL. Los perfiles (perfiles/<nombre>/) importan estas funciones.
"""
import argparse, datetime as dt, re, sys
from pathlib import Path

RUT = re.compile(r"\b\d{1,2}\.?\d{3}\.?\d{3}-[\dkK]\b")
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
PHONE = re.compile(r"(?<!\d)(?:\+?56\s?)?9\s?\d{4}\s?\d{4}(?!\d)")
SENSITIVE_KEYS = re.compile(r'"(rut[\w]*|direccion[\w]*|nombre_cliente|cliente[\w]*|tecnico[\w]*|nombre_tecnico|telefono[\w]*|email|correo)"\s*:', re.I)
DATE = re.compile(r'"(last_update|corte|generado|fecha_corte)"\s*:\s*"(\d{4}-\d{2}-\d{2})')
EXTERNAL = re.compile(r'(?:src|href)="(https?://[^"]+)"')

out = {"FAIL": 0, "WARN": 0}


def say(level, msg):
    if level in out:
        out[level] += 1
    print(f"[{level}] {msg}")


def scan_payload(path, label):
    text = path.read_text(encoding="utf-8", errors="replace")
    hits = {"RUT": RUT.findall(text), "correo": EMAIL.findall(text), "teléfono": PHONE.findall(text)}
    for kind, found in hits.items():
        if found:
            say("FAIL", f"{label}: posible {kind} en el payload ({len(found)}), ej. {found[0]!r}")
    keys = sorted({k.lower() for k in SENSITIVE_KEYS.findall(text)})
    if keys:
        say("FAIL", f"{label}: campos sensibles en el payload: {', '.join(keys)}")
    bad = text.count("�")
    if bad:
        i = text.index("�")
        say("FAIL", f"{label}: {bad} caracteres dañados (U+FFFD, problema de codificación), ej. {text[max(0, i-20):i+10]!r}")
    dates = [d for _, d in DATE.findall(text)]
    if dates:
        newest = max(dates)
        age = (dt.date.today() - dt.date.fromisoformat(newest)).days
        say("WARN" if age > 2 else "OK", f"{label}: dato más reciente {newest} (hace {age} días)")
    if not any(hits.values()) and not keys and not bad:
        say("OK", f"{label}: sin RUT, correos, teléfonos, campos sensibles ni texto dañado")


STYLE = re.compile(r"<style[^>]*>(.*?)</style>", re.S)
CSS_CLASS = re.compile(r"\.([a-zA-Z][\w-]*)(?=[^{}]*\{)")
JS_FUNC = re.compile(r"(?:function\s+([A-Za-z_$][\w$]*)\s*\(|(?:const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:\([^)]*\)|[\w$]+)\s*=>)")
JSON_KEY = re.compile(r'"([a-z_][\w]*)"\s*:')  # solo minúscula: las claves con mayúscula son datos (zonas, agencias, estados)


def dead_code(html, label, folder=None, page="index.html"):
    """Sospechas de código muerto: clases CSS, funciones JS, campos del payload y archivos sin uso.
    shortcut: busca el nombre como palabra en el resto del archivo; clases armadas con '+' o `${}` salen como falso positivo."""
    css = " ".join(STYLE.findall(html))
    rest = STYLE.sub("", html)
    if folder is not None:  # el JS propio en archivos aparte también usa clases
        for src in re.findall(r'<script[^>]*src="([^"]+)"', html):
            js = folder / src
            if "vendor" not in src and not src.startswith("http") and js.exists():
                rest += "\n" + js.read_text(encoding="utf-8", errors="replace")
    words = set(re.findall(r"[\w-]+", rest)) | set(re.findall(r"\w+", rest))  # una pasada; buscar cada nombre con regex se cuelga con payloads grandes
    word = lambda name, _text=None: name in words
    classes = sorted({c for c in CSS_CLASS.findall(css) if not word(c)})
    if classes:
        say("WARN", f"{label}: clases CSS sin uso en el HTML/JS ({len(classes)}): {', '.join(classes[:15])}")
    funcs = sorted({a or b for a, b in JS_FUNC.findall(rest)})
    count = {}
    for t in re.findall(r"(?<![\w$.])[A-Za-z_$][\w$]*", rest.replace("...", " ")):  # el spread no es acceso a propiedad
        count[t] = count.get(t, 0) + 1
    unused = [f for f in funcs if count.get(f, 0) == 1]
    if unused:
        say("WARN", f"{label}: funciones JS definidas y nunca llamadas: {', '.join(unused)}")
    if folder is None:
        return
    for p in sorted(folder.glob("payload*.js")) + sorted(folder.glob("payload*.json")):
        keys = sorted({k for k in JSON_KEY.findall(p.read_text(encoding="utf-8", errors="replace")) if not word(k)})
        if keys:
            say("WARN", f"{label}/{p.name}: campos que la página no lee ({len(keys)}): {', '.join(keys[:15])}")
    files = [p.name for p in folder.iterdir() if p.is_file() and p.name != page and p.name not in html]
    if files:
        say("WARN", f"{label}: archivos de la carpeta que {page} no referencia: {', '.join(sorted(files))}")
    if not (classes or unused):
        say("OK", f"{label}: sin clases CSS ni funciones JS huérfanas")


def page_checks(html, label, folder=None, external="warn", page="index.html"):
    """Chequeos de una página: recursos externos (FAIL o WARN según el sitio), innerHTML sin esc(),
    código que sobra y datos sensibles en los payloads de su carpeta."""
    ext = sorted(set(EXTERNAL.findall(html)))
    ext = [u for u in ext if not u.rstrip("/").endswith("fonts.googleapis.com")] or ext
    if ext:
        say(external.upper(), f"{label}: recursos externos (todo debe ir en assets/vendor o assets/fonts): {', '.join(ext)}")
    raw = [i + 1 for i, line in enumerate(html.splitlines()) if "innerHTML" in line and "${" in line and "esc(" not in line]
    if raw:
        say("WARN", f"{label}: innerHTML con datos sin esc() en líneas {raw[:8]} (revisar si el dato viene de una fuente externa)")
    dead_code(html, label, folder, page)
    for p in sorted(folder.glob("*")) if folder is not None else []:
        if p.suffix in (".json",) or p.name.startswith(("payload", "muestra")) and p.suffix == ".js":
            scan_payload(p, f"{label}/{p.name}")


def check(target, extras=(), external="warn"):
    t = Path(target)
    f = t / "index.html" if t.is_dir() else t
    html = f.read_text(encoding="utf-8", errors="replace")
    page_checks(html, f.parent.name or str(f.parent), f.parent, external, f.name)
    for e in extras:
        scan_payload(Path(e), Path(e).name)
    print(f"\nResumen: {out['FAIL']} FAIL · {out['WARN']} WARN")
    return out["FAIL"] == 0


def selftest():
    assert RUT.search("rut 12.345.678-K") and RUT.search("9876543-2") and not RUT.search("2026-11-12")
    assert PHONE.search("+56 9 1234 5678") and not PHONE.search("1234567890123")
    assert SENSITIVE_KEYS.search('{"nombre_tecnico": "x"}') and not SENSITIVE_KEYS.search('{"ticket": "INC1"}')
    out.update(FAIL=0, WARN=0)
    dead_code('<style>.usada{} .vieja{} .b:hover{}</style><div class="usada b"></div><script>function f(){} function g(){} g(); function h(){} const o = {...h()};</script>', "t")
    assert out["WARN"] == 2  # .vieja y f()
    out.update(FAIL=0, WARN=0)
    page_checks('<script src="https://cdn.x/lib.js"></script>', "t", external="fail")
    assert out["FAIL"] == 1
    out.update(FAIL=0, WARN=0)
    print("selftest OK")


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest()
        sys.exit(0)
    ap = argparse.ArgumentParser()
    ap.add_argument("target")
    ap.add_argument("--extra", nargs="*", default=[])
    ap.add_argument("--external", choices=["fail", "warn"], default="warn")
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(0 if check(a.target, a.extra, a.external) else 1)

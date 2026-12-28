# Junta el juego en un solo HTML que se abre con doble clic, sin servidor ni conexión. Lleva dentro el código, los datos, los dibujos, el audio y los mods que haya en mods/.
# Uso: python herramientas/portatil.py [salida.html] [--sin-mods]    Necesita Python 3 y esbuild en el PATH.
# Trabaja en una copia temporal: solo ahí se cambian las rutas para que pasen por window.recurso. Si lleva mods de otros, ese HTML no se publica.
from pathlib import Path as P
import base64, json, re, shutil, subprocess, sys, tempfile, urllib.request

RAIZ = P(__file__).resolve().parents[1]
CARPETAS = 'audio combate contenido criaturas editor entrenadores escenario interfaz motor nucleo paquetes refugio render roguelike vendor'.split()
TIPOS = {'.gif': 'image/gif', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.zip': 'application/zip'}
AUDIO = 'audio/umbral-audio.js'
# Sustituciones: si el juego cambia una de estas líneas, aquí se avisa
CAMBIOS = [
    ('criaturas/actor.js', 'const rutaDe = a =>', 'const origen = a =>'),
    ('criaturas/actor.js', 'export const rutaSprite', 'const rutaDe = a => window.recurso(origen(a));\nexport const rutaSprite'),
    ('criaturas/actor.js', 'i.src = src', 'i.src = window.recurso(src)'),
    ('audio/audio.js', "s.src = 'audio/umbral-audio.js'", "s.src = window.recurso('audio/umbral-audio.js')"),
    ('contenido/mods-origen.js', 'url: r => `/mods/${ruta(nombre)}/${ruta(r)}`', 'url: r => window.recurso(`/mods/${ruta(nombre)}/${ruta(r)}`)'),
]
ARRANQUE = r"""(()=>{
const files=ASSETS,cache=new Map(),real=window.fetch.bind(window),tipos={js:'text/javascript',gif:'image/gif',png:'image/png',webp:'image/webp',json:'application/json',zip:'application/zip'};
const key=s=>decodeURIComponent(String(s).replace(/^\.?\//,'').split('?')[0]);
const bytes=k=>Uint8Array.from(atob(files[k]),c=>c.charCodeAt(0));
window.recurso=s=>{const k=key(s);if(!Object.hasOwn(files,k))return s;if(!cache.has(k))cache.set(k,URL.createObjectURL(new Blob([bytes(k)],{type:tipos[k.split('.').pop()]})));return cache.get(k);};
window.fetch=async(s,o)=>{if(typeof s!=='string'||/^(blob|data|https?):/.test(s))return real(s,o);if(o?.method&&o.method!=='GET')return new Response(null,{status:403});const k=key(s);return Object.hasOwn(files,k)?new Response(bytes(k)):new Response(null,{status:404});};
})();"""


def indice(mods):
    L = []
    for m in sorted(mods.iterdir()) if mods.is_dir() else []:
        if m.name.startswith('_'):
            continue
        if m.is_dir() and any(m.rglob('manifest.json')):
            L.append({'nombre': m.name, 'fijo': True, 'archivos': [[f.relative_to(m).as_posix(), f.stat().st_size] for f in sorted(m.rglob('*')) if f.is_file()]})
        elif m.suffix == '.zip':
            L.append({'nombre': m.name, 'tipo': 'zip', 'fijo': True})
    return {'solo_lectura': True, 'mods': L}


def letras(url):  # mete dentro la letra pixelada del juego. Si al juntarlo no hay conexión, avisa y se usa la de reserva
    def baja(u):
        with urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 Chrome/120'}), timeout=20) as r:
            return r.read()
    try:
        css = baja(url).decode('utf-8')
        return '<style>' + re.sub(r'url\((https://[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(baja(m[1])).decode() + ')', css) + '</style>'
    except OSError as e:
        print(f'Aviso: sin la letra del juego, no se ha podido bajar ({e})')
        return ''


def main():
    args = [a for a in sys.argv[1:] if a != '--sin-mods']
    destino = P(args[0]).resolve() if args else RAIZ / 'Umbral_Equilibrado.html'
    exe = shutil.which('esbuild')
    if not exe:
        raise SystemExit('Falta esbuild en el PATH')
    with tempfile.TemporaryDirectory() as tmp:
        w = P(tmp) / 'juego'
        w.mkdir()
        for c in CARPETAS:
            shutil.copytree(RAIZ / c, w / c)
        if '--sin-mods' not in sys.argv and (RAIZ / 'mods').is_dir():
            shutil.copytree(RAIZ / 'mods', w / 'mods', ignore=shutil.ignore_patterns('_*'))
        (w / 'mods').mkdir(exist_ok=True)
        (w / 'mods/indice.json').write_text(json.dumps(indice(w / 'mods')), encoding='utf-8')
        for f, a, b in CAMBIOS:
            s = (w / f).read_text(encoding='utf-8')
            if s.count(a) != 1:
                raise SystemExit(f'{f} ha cambiado: no se encuentra «{a}». Ajusta CAMBIOS en este archivo.')
            (w / f).write_text(s.replace(a, b), encoding='utf-8')
        subprocess.run([exe, 'nucleo/game.js', '--bundle', '--format=iife', '--minify', '--log-level=warning', '--outfile=bundle.js'], check=True, cwd=w)
        d = {}
        for f in sorted(w.rglob('*')):
            r = f.relative_to(w).as_posix()
            if f.is_file() and (f.suffix.lower() in TIPOS or r == AUDIO):
                d[r] = base64.b64encode(f.read_bytes()).decode()
        h = (RAIZ / 'index.html').read_text(encoding='utf-8')
        h = re.sub('<link rel="stylesheet" href="(.*?)">', lambda m: letras(m[1]) if m[1].startswith('http') else '<style>' + (w / m[1]).read_text(encoding='utf-8') + '</style>', h)
        js = ARRANQUE.replace('ASSETS', json.dumps(d, separators=(',', ':')))
        codigo = (w / 'bundle.js').read_text(encoding='utf-8').replace('</script', '<\\/script')
        destino.write_text(h.split('<script type="module"')[0] + '<script>' + js + '</script><script>' + codigo + '</script></body></html>\n', encoding='utf-8')
    print(f'{destino} ({destino.stat().st_size / 1e6:.1f} MB)')


main()

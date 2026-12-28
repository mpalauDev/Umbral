"""Busca e instala versiones nuevas de main para la web pública de Umbral.

Lo del repositorio es contenido de terceros: aquí solo se leen datos de Git. Publicar lo hace actualizar.sh, que vive fuera del repositorio.
  GET  /estado   qué versión hay puesta, cuál es la última y el historial de main
  POST /aplicar  {"clave": "...", "commit": "..."} instala justo el commit que se ha enseñado
"""
import hmac, json, os, re, subprocess, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BASE = os.environ.get('UMBRAL_DIR', '/srv/umbral')
CLAVE = os.environ.get('UMBRAL_CLAVE', '/run/secrets/clave')
REPO, SCRIPT = f'{BASE}/repo', f'{BASE}/actualizar.sh'
SHA = re.compile(r'[0-9a-f]{40}')
ENTORNO = {'PATH': '/usr/local/bin:/usr/bin:/bin', 'LC_ALL': 'C.UTF-8', 'HOME': '/tmp', 'GIT_CONFIG_GLOBAL': '/dev/null',
           'GIT_CONFIG_NOSYSTEM': '1', 'GIT_TERMINAL_PROMPT': '0', 'GIT_NO_REPLACE_OBJECTS': '1'}
VALE, TOPE = 30, 50  # segundos que vale una consulta a GitHub; versiones que se enseñan
cerrojo, instalando = threading.Lock(), threading.Lock()
guardado = {'cuando': 0.0, 'datos': None}
fallos = []


def git(*orden, tiempo=60):
    fijo = ['git', '-C', REPO, '-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', '-c', 'transfer.fsckObjects=true', '-c', 'gc.auto=0', '-c', 'maintenance.auto=false']
    return subprocess.run([*fijo, *orden], env=ENTORNO, capture_output=True, check=True, timeout=tiempo).stdout.decode('utf-8', 'replace')


def publicado():
    try:
        with open(f'{BASE}/web/umbral/.version', encoding='ascii') as f:
            v = f.read(40)
        return v if SHA.fullmatch(v) else None
    except (OSError, UnicodeDecodeError):
        return None


def visto():
    try:
        return git('rev-parse', '--verify', '-q', 'refs/umbral/visto^{commit}').strip()
    except subprocess.CalledProcessError:
        return None


def versiones(hasta):
    """Una por cada cosa que ha entrado en main, de la más nueva a la más vieja."""
    L = []
    for trozo in git('log', '--first-parent', f'--max-count={TOPE}', '--format=%H%x00%an%x00%cI%x00%s%x00%b%x01', hasta).split('\x01'):
        if not trozo.strip():
            continue
        sha, autor, fecha, titulo, cuerpo = trozo.strip('\n').split('\0')
        if titulo.startswith('Merge pull request'):  # GitHub pone el título del pull request en el cuerpo
            titulo = next((x.strip() for x in cuerpo.splitlines() if x.strip()), titulo)
        elif titulo.startswith('Merge '):
            titulo = 'Unión de ramas'
        L.append({'commit': sha, 'autor': autor[:80], 'fecha': fecha, 'titulo': titulo[:200]})
    return L


def mira():
    puesto = publicado()
    ultimo = git('ls-remote', 'origin', 'refs/heads/main', tiempo=20).split('\t')[0]
    if not SHA.fullmatch(ultimo):
        raise ValueError('main ilegible')
    # La referencia es propia: no se cruza con la de actualizar.sh
    if ultimo != visto():
        git('fetch', '-q', '--no-tags', '--no-recurse-submodules', 'origin', '+refs/heads/main:refs/umbral/visto', tiempo=120)
        ultimo = visto()
    s = {'publicado': puesto, 'disponible': ultimo, 'historial': versiones(ultimo), 'ficheros': 0}
    if puesto and puesto != ultimo:
        s['ficheros'] = len(git('diff', '--name-only', '--no-ext-diff', '--no-textconv', '-z', puesto, ultimo).split('\0')) - 1
    return s


def estado():
    with cerrojo:
        if time.monotonic() - guardado['cuando'] > VALE or not guardado['datos'] or guardado['datos'].get('publicado') != publicado():
            try:
                guardado['datos'] = mira()
            except (subprocess.SubprocessError, OSError, ValueError) as e:
                print('estado:', type(e).__name__, (getattr(e, 'stderr', b'') or b'')[-300:], flush=True)
                guardado['datos'] = {'publicado': publicado(), 'error': True}
            guardado['cuando'] = time.monotonic()
        return guardado['datos']


def clave_buena(dada):
    with open(CLAVE, encoding='utf-8') as f:
        buena = f.read().strip()
    return len(buena) >= 16 and isinstance(dada, str) and hmac.compare_digest(dada.encode(), buena.encode())


def aplica(commit):
    r = subprocess.run(['/bin/bash', SCRIPT, '--forzar'], env={**ENTORNO, 'UMBRAL_DIR': BASE, 'UMBRAL_ESPERADO': commit}, capture_output=True, timeout=300)
    guardado['cuando'] = 0.0
    if r.returncode == 0 and publicado() == commit:
        return 200, {'publicado': commit}
    ultima = (r.stdout.decode('utf-8', 'replace').strip().splitlines() or [''])[-1]
    print('aplicar:', r.returncode, ultima, flush=True)
    if r.returncode == 76:
        return 409, {}
    return 500, {'motivo': ultima.split(': ', 1)[-1][:200]}


class Pide(BaseHTTPRequestHandler):
    timeout = 15

    def contesta(self, codigo, datos):
        b = json.dumps(datos, ensure_ascii=False).encode()
        self.send_response(codigo)
        for k, v in (('Content-Type', 'application/json; charset=utf-8'), ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'), ('Content-Length', str(len(b)))):
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def do_GET(self):
        self.contesta(200, estado()) if self.path == '/estado' else self.contesta(404, {})

    def do_POST(self):
        if self.path != '/aplicar' or self.headers.get_content_type() != 'application/json':
            return self.contesta(404, {})
        try:
            n = int(self.headers.get('Content-Length', ''))
            d = json.loads(self.rfile.read(n)) if 0 < n <= 1024 else None
        except ValueError:
            d = None
        if not isinstance(d, dict) or not isinstance(d.get('commit'), str) or not SHA.fullmatch(d['commit']):
            return self.contesta(400, {})
        with cerrojo:
            ahora = time.monotonic()
            fallos[:] = [t for t in fallos if ahora - t < 60]
            if not clave_buena(d.get('clave')):  # la clave buena entra siempre: nadie puede dejar fuera al dueño a base de fallar
                fallos.append(ahora)
                return self.contesta(429 if len(fallos) > 10 else 403, {})
        if not instalando.acquire(blocking=False):
            return self.contesta(500, {'motivo': 'Ya se está instalando.'})
        try:
            self.contesta(*aplica(d['commit']))
        except (subprocess.SubprocessError, OSError) as e:
            print('aplicar:', type(e).__name__, flush=True)
            self.contesta(500, {'motivo': 'Ha tardado demasiado o ha fallado el servidor.'})
        finally:
            instalando.release()


if __name__ == '__main__':
    ThreadingHTTPServer(('', 8080), Pide).serve_forever()

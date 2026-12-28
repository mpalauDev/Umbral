# Sirve esta carpeta solo en este PC y abre el juego en el navegador. Con -Pagina editor.html abre el editor de fichas
param([switch]$SinNavegador, [string]$Pagina = '')
$raiz = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$tipos = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'; '.gif' = 'image/gif'; '.csv' = 'text/csv; charset=utf-8'; '.webp' = 'image/webp'; '.zip' = 'application/zip' }
# Puerto fijo: la partida guardada depende de la direccion
$url = 'http://localhost:8017/'
$s = New-Object System.Net.HttpListener
$s.Prefixes.Add($url)
# Si ya hay un Umbral abierto puede ser otra version: el juego avisa en vez de abrirla. El editor y los catalogos si usan el que este abierto
try { $s.Start() } catch { if ($Pagina -and -not $SinNavegador) { Start-Process ($url + $Pagina); exit 0 }; Write-Host 'No se pudo arrancar: el puerto 8017 esta ocupado. Cierra la ventana negra de la otra copia de Umbral y vuelve a abrir JUGAR.bat.'; exit 1 }
Write-Host "Umbral en $url  Cierra esta ventana para apagarlo."
if (-not $SinNavegador) { Start-Process ($url + $Pagina) }
# Los mods van en la carpeta mods. Se crea si falta, para que solo haya que copiar dentro
$mods = Join-Path $raiz 'mods'
[void](New-Item -ItemType Directory -Force -Path $mods)
# Lo unico que el juego puede escribir: las fichas de un mod en carpeta, las de otro catalogo y los .zip que se importan. El juego base (paquetes/umbral) no se toca nunca
$editable = '^(mods/[a-z0-9][a-z0-9_-]*/((manifest|creatures|moves|abilities|learnsets|evolutions|assets|natures|items|types|game)\.json|sprites/(0|[1-9]\d*)(_accion)?\.gif|sprites/(0|[1-9]\d*)\.json)|paquetes/(?!umbral/)[a-z0-9_-]+/((creatures|moves|abilities|learnsets|evolutions|assets|natures|items)\.json|sprites/(0|[1-9]\d*)\.gif))$'
$unzip = '^mods/[a-z0-9][a-z0-9_-]*\.zip$'
# Texto entre comillas para un JSON
function Texto([string]$t) { '"' + ($t.Replace('\', '\\').Replace('"', '\"') -replace '[\x00-\x1f]', ' ') + '"' }
# Que mods hay: carpetas, con sus archivos, y .zip. Los que empiezan por _ no cuentan
function Mods {
  $L = foreach ($q in Get-ChildItem -LiteralPath $mods | Where-Object { $_.Name -notmatch '^[_.]' } | Sort-Object Name) {
    if ($q.PSIsContainer) {
      $b = $q.FullName.TrimEnd('\', '/').Length + 1
      $A = foreach ($a in Get-ChildItem -LiteralPath $q.FullName -Recurse -File) { '[' + (Texto $a.FullName.Substring($b).Replace('\', '/')) + ',' + $a.Length + ']' }
      '{"nombre":' + (Texto $q.Name) + ',"tipo":"carpeta","archivos":[' + ($A -join ',') + ']}'
    } elseif ($q.Extension -eq '.zip') { '{"nombre":' + (Texto $q.Name) + ',"tipo":"zip","bytes":' + $q.Length + '}' }
  }
  '{ "mods": [' + ($L -join ',') + '] }'
}
while ($s.IsListening) {
  $c = $s.GetContext()
  try {
    $r = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $r) { $r = 'index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $raiz $r))
    if ($c.Request.HttpMethod -eq 'PUT') {
      $tope = if ($r -cmatch $unzip) { 400MB } elseif ($r -cmatch $editable) { 20MB } else { 0 }
      if ($c.Request.Headers['X-Umbral'] -eq 'editor' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -lt $tope) {
        [void](New-Item -ItemType Directory -Force -Path (Split-Path -Parent $f))
        $m = New-Object IO.MemoryStream
        $c.Request.InputStream.CopyTo($m)
        [IO.File]::WriteAllBytes("$f.tmp", $m.ToArray())
        Move-Item -LiteralPath "$f.tmp" -Destination $f -Force
        $c.Response.StatusCode = 204
      } else { $c.Response.StatusCode = 403 }
    } elseif ($c.Request.HttpMethod -eq 'DELETE') {
      # Quitar un mod no lo borra: lo aparta en mods/_quitados
      if ($c.Request.Headers['X-Umbral'] -eq 'editor' -and $r -match '^mods/[^/\\_.][^/\\]*$' -and (Split-Path -Parent $f) -eq $mods -and (Test-Path -LiteralPath $f)) {
        $q = Join-Path $mods '_quitados'
        [void](New-Item -ItemType Directory -Force -Path $q)
        Move-Item -LiteralPath $f -Destination (Join-Path $q ((Get-Date -Format 'yyyyMMdd-HHmmss') + '-' + (Split-Path -Leaf $f)))
        $c.Response.StatusCode = 204
      } else { $c.Response.StatusCode = 403 }
    } elseif ($r -ceq 'mods/indice.json') {
      $b = [Text.Encoding]::UTF8.GetBytes((Mods))
      $c.Response.ContentType = $tipos['.json']
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $c.Response.ContentLength64 = $b.Length
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } elseif ($r -ceq 'paquetes/indice.json') {
      # Los catalogos son las carpetas que hay en paquetes con un manifest.json dentro
      $n = @(Get-ChildItem -LiteralPath (Join-Path $raiz 'paquetes') -Directory | Where-Object { Test-Path -LiteralPath (Join-Path $_.FullName 'manifest.json') } | Sort-Object Name | ForEach-Object { '"' + $_.Name + '"' })
      $b = [Text.Encoding]::UTF8.GetBytes('{ "paquetes": [' + ($n -join ', ') + '] }')
      $c.Response.ContentType = $tipos['.json']
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $c.Response.ContentLength64 = $b.Length
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } elseif ($f.StartsWith($raiz) -and (Test-Path -LiteralPath $f -PathType Leaf)) {
      $b = [IO.File]::ReadAllBytes($f)
      $t = $tipos[[IO.Path]::GetExtension($f).ToLower()]
      if ($t) { $c.Response.ContentType = $t }
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $c.Response.ContentLength64 = $b.Length
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}

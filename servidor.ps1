# Sirve esta carpeta solo en este PC y abre el juego en el navegador
param([switch]$SinNavegador)
$raiz = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\', '/') + [IO.Path]::DirectorySeparatorChar
$tipos = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.png' = 'image/png'; '.gif' = 'image/gif' }
# Puerto fijo: la partida guardada depende de la direccion
$url = 'http://localhost:8017/'
$s = New-Object System.Net.HttpListener
$s.Prefixes.Add($url)
try { $s.Start() } catch { Write-Host 'No se pudo arrancar. Puede que el juego ya este abierto en otra ventana.'; if (-not $SinNavegador) { Start-Process $url }; exit 1 }
Write-Host "Umbral en $url  Cierra esta ventana para apagarlo."
if (-not $SinNavegador) { Start-Process $url }
while ($s.IsListening) {
  $c = $s.GetContext()
  try {
    $r = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    if (-not $r) { $r = 'index.html' }
    $f = [IO.Path]::GetFullPath((Join-Path $raiz $r))
    if ($f.StartsWith($raiz) -and (Test-Path -LiteralPath $f -PathType Leaf)) {
      $b = [IO.File]::ReadAllBytes($f)
      $t = $tipos[[IO.Path]::GetExtension($f).ToLower()]
      if ($t) { $c.Response.ContentType = $t }
      $c.Response.Headers.Add('Cache-Control', 'no-cache')
      $c.Response.ContentLength64 = $b.Length
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404 }
  } catch { } finally { try { $c.Response.Close() } catch { } }
}

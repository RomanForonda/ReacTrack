param([string]$Root, [int]$Port, [string]$Mock, [string]$Cloud)
# Small web server for the tests (started by run.ps1, one per "device").
#  - Serves the app from $Root, but lib/supabase.js is replaced by the fake
#    Supabase ($Mock = mock-supabase.js): no real cloud is touched.
#  - /__cloud reads (GET) or writes (PUT) the fake cloud: one JSON file
#    ($Cloud) shared by the two devices.
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8';
  '.svg'='image/svg+xml'; '.png'='image/png'; '.wasm'='application/wasm'; '.json'='application/json';
  '.webmanifest'='application/manifest+json'; '.txt'='text/plain' }
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
$rootFull = [IO.Path]::GetFullPath($Root)
while ($listener.IsListening) {
  $context = $listener.GetContext()
  try {
    $path = [Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart('/'))
    if ($path -eq '__cloud') {
      if ($context.Request.HttpMethod -eq 'PUT') {
        $body = [IO.StreamReader]::new($context.Request.InputStream, [Text.Encoding]::UTF8).ReadToEnd()
        [IO.File]::WriteAllText($Cloud, $body, [Text.UTF8Encoding]::new($false))
      } else {
        $text = if (Test-Path $Cloud) { [IO.File]::ReadAllText($Cloud) } else { '{}' }
        $bytes = [Text.Encoding]::UTF8.GetBytes($text)
        $context.Response.ContentType = 'application/json'
        $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      }
      continue
    }
    if ($path -eq '' -or $path.EndsWith('/')) { $path += 'index.html' }
    $file = if ($path -eq 'lib/supabase.js') { $Mock } else { [IO.Path]::GetFullPath((Join-Path $Root $path)) }
    # (only files inside the app folder: nothing else of the computer)
    if (($path -eq 'lib/supabase.js' -or $file.StartsWith($rootFull)) -and (Test-Path $file -PathType Leaf)) {
      $bytes = [IO.File]::ReadAllBytes($file)
      $extension = [IO.Path]::GetExtension($file).ToLower()
      $context.Response.ContentType = $types[$extension] ?? 'application/octet-stream'
      $context.Response.Headers.Add('Cache-Control', 'no-store')
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else { $context.Response.StatusCode = 404 }
  } catch {} finally { $context.Response.Close() }
}

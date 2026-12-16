# =============================================================
#  ReacTrack · tools/make-icons.ps1
#  Makes the icons of the app (icons/icon-180.png, 192 and 512) from the
#  drawing icons/icon-source.svg, using the Chrome you already have
#  (nothing to install).
#
#  Run it from the folder of the project:
#     pwsh tools/make-icons.ps1
#
#  When to run it: after changing icons/icon-source.svg (colours, shape…).
#  The .png files are the ones the phone really uses, so they have to be
#  made again every time the drawing changes.
# =============================================================
param(
  [string]$Chrome,              # path of chrome.exe (found by itself if empty)
  [int[]]$Sizes = @(180, 192, 512)
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$source = Join-Path $root 'icons/icon-source.svg'
if (-not (Test-Path $source)) { throw "icons/icon-source.svg not found" }

if (-not $Chrome) {
  $Chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  if (-not $Chrome) { throw 'Chrome or Edge not found: pass its path with -Chrome' }
}

$work = Join-Path ([IO.Path]::GetTempPath()) ("reactrack-icons-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Force $work | Out-Null
try {
  $svg = [IO.File]::ReadAllText($source)
  foreach ($size in $Sizes) {
    # A page of exactly size × size pixels with the drawing filling it,
    # with no margins and no scroll bars.
    $page = @"
<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html, body { margin: 0; padding: 0; overflow: hidden; background: transparent; }
  svg { display: block; width: ${size}px; height: ${size}px; }
</style></head><body>$svg</body></html>
"@
    $pagePath = Join-Path $work "icon-$size.html"
    [IO.File]::WriteAllText($pagePath, $page, [Text.UTF8Encoding]::new($false))
    $shot = Join-Path $work "icon-$size.png"
    # --force-device-scale-factor=1: one pixel of the drawing = one pixel
    # of the file, whatever the zoom of the screen is.
    & $Chrome --headless=new --disable-gpu --hide-scrollbars `
      --force-device-scale-factor=1 --window-size="$size,$size" `
      --screenshot="$shot" "file:///$($pagePath -replace '\\','/')" 2>$null | Out-Null
    if (-not (Test-Path $shot)) { throw "Chrome did not make the picture of $size px" }
    Copy-Item $shot (Join-Path $root "icons/icon-$size.png") -Force
    $kb = [math]::Round((Get-Item $shot).Length / 1kb, 1)
    Write-Host "  icons/icon-$size.png  ($size x $size, $kb KB)" -ForegroundColor Green
  }
  Write-Host "`nDone. Remember to change VERSION in sw.js so the phones take the new icons." -ForegroundColor Cyan
} finally {
  Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
}

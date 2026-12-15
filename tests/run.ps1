# =============================================================
#  ReacTrack · tests/run.ps1
#  Runs the automatic tests of the app in a hidden Chrome (or Edge) and says
#  which steps pass (✔) and which fail (✖). Nothing real is touched: the app
#  uses a FAKE Supabase (mock-supabase.js) and its own temporary browser.
#
#  How to run it (PowerShell 7, in the folder of the project):
#     pwsh tests/run.ps1                     all the suites
#     pwsh tests/run.ps1 -Suite discover     only the suites whose name has "discover"
#     pwsh tests/run.ps1 -Screenshots        also a picture of each step (tests/output)
#
#  Each suite (tests/suites/*.txt) has two "devices", A and B (two separate
#  browsers, like two phones). Steps are separated by a line "----":
#
#     A                                 ← device that runs the step
#     # Ana shares the notebook         ← description (optional)
#     # expect "invitations":1          ← text the result MUST contain (any number)
#     # expect-not "error"              ← text the result must NOT contain
#     (async () => { ...; return JSON.stringify({...}); })()   ← JavaScript
# =============================================================
param(
  [string[]]$Suite,     # part of the name of the suites to run (default: all)
  [switch]$Screenshots, # save a picture of each step in tests/output
  [string]$Chrome       # path of chrome.exe / msedge.exe (found by itself if empty)
)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$tests = $PSScriptRoot
$root = Split-Path $tests -Parent
$output = Join-Path $tests 'output'
New-Item -ItemType Directory -Force $output | Out-Null

if (-not $Chrome) {
  $Chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
  ) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
  if (-not $Chrome) { throw 'Chrome or Edge not found: pass its path with -Chrome' }
}

$PORTS = 8771, 8772   # device A, device B
$DEBUG_PORT = 9336
$STEP_TIMEOUT = 90    # seconds: a step that takes longer fails (and the suite stops)


# ---------- Talking to the browser (Chrome DevTools Protocol) ----------

$script:messageId = 0
$script:buffer = New-Object byte[] 1048576
$script:dialogs = [Collections.Generic.List[string]]::new()

function Send-Raw($ws, $message) {
  $bytes = [Text.Encoding]::UTF8.GetBytes(($message | ConvertTo-Json -Depth 6 -Compress))
  $ws.SendAsync([ArraySegment[byte]]::new($bytes), 'Text', $true, [Threading.CancellationToken]::None).Wait()
}

# Sends a command and waits for its answer. An unexpected window of the page
# (alert, confirm, "leave the page?") would block everything: it is closed
# ("Cancel") and written down, and the step fails.
function Send-Cdp($ws, [string]$method, $params = @{}) {
  $script:messageId++
  $id = $script:messageId
  Send-Raw $ws @{ id = $id; method = $method; params = $params }
  $deadline = [DateTime]::Now.AddSeconds($STEP_TIMEOUT)
  while ($true) {
    $remaining = $deadline - [DateTime]::Now
    if ($remaining.TotalMilliseconds -le 0) { throw "no answer after $STEP_TIMEOUT s" }
    $cancel = [Threading.CancellationTokenSource]::new($remaining)
    $stream = [IO.MemoryStream]::new()
    do {
      $task = $ws.ReceiveAsync([ArraySegment[byte]]::new($script:buffer), $cancel.Token)
      try { $task.Wait() } catch { throw "no answer after $STEP_TIMEOUT s" }
      $stream.Write($script:buffer, 0, $task.Result.Count)
    } while (-not $task.Result.EndOfMessage)
    $message = [Text.Encoding]::UTF8.GetString($stream.ToArray()) | ConvertFrom-Json
    if ($message.method -eq 'Page.javascriptDialogOpening') {
      $script:dialogs.Add($message.params.message)
      $script:messageId++
      Send-Raw $ws @{ id = $script:messageId; method = 'Page.handleJavaScriptDialog'; params = @{ accept = $false } }
      continue
    }
    if ($message.id -eq $id) { return $message }
  }
}

function Connect-Page([string]$url) {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  $ws.ConnectAsync([Uri]$url, [Threading.CancellationToken]::None).Wait()
  Send-Cdp $ws 'Page.enable' | Out-Null
  $mobile = $script:width -lt 700
  Send-Cdp $ws 'Emulation.setDeviceMetricsOverride' @{ width = $script:width; height = ($mobile ? 844 : 900); deviceScaleFactor = 1; mobile = $mobile } | Out-Null
  return $ws
}


# ---------- Reading a suite ----------

function Read-Steps([string]$file) {
  $steps = @()
  foreach ($block in ([IO.File]::ReadAllText($file) -split "(?m)^----\s*$")) {
    $lines = @($block.Trim() -split "`r?`n")
    # (lines "# ..." at the very top of the file, e.g. "# width 390", are not part of a step)
    while ($lines.Count -and $lines[0].StartsWith('#')) { $lines = @($lines | Select-Object -Skip 1) }
    if (-not $lines -or -not $lines[0]) { continue }
    $step = [ordered]@{ device = $lines[0].Trim(); title = ''; expect = @(); expectNot = @(); code = '' }
    $i = 1
    while ($i -lt $lines.Count -and $lines[$i].TrimStart().StartsWith('#')) {
      $line = $lines[$i].Trim()
      if ($line -match '^#\s*expect-not\s+(.+)$') { $step.expectNot += $Matches[1].Trim() }
      elseif ($line -match '^#\s*expect\s+(.+)$') { $step.expect += $Matches[1].Trim() }
      else { $step.title = $line.TrimStart('#').Trim() }
      $i++
    }
    $step.code = ($lines[$i..($lines.Count - 1)]) -join "`n"
    $steps += $step
  }
  return $steps
}


# ---------- Running a suite ----------

function Stop-TestChrome([string]$profile) {
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -like "*$profile*" } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

function Invoke-Suite([string]$file) {
  $name = [IO.Path]::GetFileNameWithoutExtension($file)
  Write-Host "`n▶ $name" -ForegroundColor Cyan
  # Screen width: "# width 390" at the top of the suite = a phone (default: 1280, a computer)
  $script:width = if ([IO.File]::ReadAllText($file) -match '^#\s*width\s+(\d+)') { [int]$Matches[1] } else { 1280 }
  $cloud = Join-Path $output "$name-cloud.json"
  $profile = Join-Path $output 'browser-profile'
  Remove-Item $cloud -ErrorAction SilentlyContinue
  Stop-TestChrome $profile
  Remove-Item $profile -Recurse -Force -ErrorAction SilentlyContinue

  $servers = foreach ($port in $PORTS) {
    Start-Job -FilePath (Join-Path $tests 'server.ps1') -ArgumentList $root, $port, (Join-Path $tests 'mock-supabase.js'), $cloud
  }
  $result = @{ passed = 0; failed = 0 }
  try {
    foreach ($port in $PORTS) { # wait until both servers answer
      for ($i = 0; $i -lt 40; $i++) {
        try { Invoke-WebRequest "http://localhost:$port/" -UseBasicParsing -TimeoutSec 2 | Out-Null; break } catch { Start-Sleep -Milliseconds 250 }
      }
    }
    Start-Process $Chrome -ArgumentList '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      "--remote-debugging-port=$DEBUG_PORT", "--user-data-dir=$profile", "http://localhost:$($PORTS[0])/" | Out-Null
    $first = $null
    for ($i = 0; $i -lt 40 -and -not $first; $i++) {
      Start-Sleep -Milliseconds 250
      try { $first = (Invoke-RestMethod "http://127.0.0.1:$DEBUG_PORT/json") | Where-Object { $_.type -eq 'page' } | Select-Object -First 1 } catch {}
    }
    if (-not $first) { throw 'the browser did not start' }
    $second = Invoke-RestMethod -Method Put "http://127.0.0.1:$DEBUG_PORT/json/new?http://localhost:$($PORTS[1])/"
    $pages = @{ A = (Connect-Page $first.webSocketDebuggerUrl); B = (Connect-Page $second.webSocketDebuggerUrl) }
    Start-Sleep -Seconds 2

    $number = 0
    foreach ($step in (Read-Steps $file)) {
      $number++
      $ws = $pages[$step.device]
      $script:dialogs.Clear()
      Send-Cdp $ws 'Page.bringToFront' | Out-Null # a page in the background draws nothing
      $answer = Send-Cdp $ws 'Runtime.evaluate' @{ expression = $step.code; awaitPromise = $true; returnByValue = $true }
      $problems = @()
      $value = ''
      if ($answer.result.exceptionDetails) {
        $problems += 'error: ' + ($answer.result.exceptionDetails.exception.description ?? $answer.result.exceptionDetails.text)
      } else {
        $value = [string]$answer.result.result.value
      }
      foreach ($text in $step.expect) { if (-not $value.Contains($text)) { $problems += "missing: $text" } }
      foreach ($text in $step.expectNot) { if ($value.Contains($text)) { $problems += "should not contain: $text" } }
      foreach ($text in $script:dialogs) { $problems += "unexpected window: $text" }

      $label = "$number ($($step.device)) $($step.title)".Trim()
      if ($problems.Count -eq 0) {
        $result.passed++
        Write-Host "  ✔ $label" -ForegroundColor Green
      } else {
        $result.failed++
        Write-Host "  ✖ $label" -ForegroundColor Red
        foreach ($problem in $problems) { Write-Host "      $problem" -ForegroundColor Red }
        $shown = if ($value.Length -gt 600) { $value.Substring(0, 600) + '…' } else { $value }
        if ($shown) { Write-Host "      result: $shown" -ForegroundColor DarkGray }
      }
      Start-Sleep -Milliseconds 600
      if ($Screenshots) {
        $picture = Send-Cdp $ws 'Page.captureScreenshot' @{ format = 'png' }
        [IO.File]::WriteAllBytes((Join-Path $output "$name-$number$($step.device).png"), [Convert]::FromBase64String($picture.result.data))
      }
    }
  } catch {
    $result.failed++
    Write-Host "  ✖ the suite stopped: $($_.Exception.Message)" -ForegroundColor Red
  } finally {
    Stop-TestChrome $profile
    $servers | Stop-Job -PassThru | Remove-Job -Force
  }
  return $result
}


# ---------- All the suites ----------

$files = Get-ChildItem (Join-Path $tests 'suites') -Filter '*.txt' | Sort-Object Name
if ($Suite) { $files = $files | Where-Object { $name = $_.Name; $Suite | Where-Object { $name -like "*$_*" } } }
$total = @{ passed = 0; failed = 0 }
foreach ($file in $files) {
  $r = Invoke-Suite $file.FullName
  $total.passed += $r.passed
  $total.failed += $r.failed
}
$color = if ($total.failed) { 'Red' } else { 'Green' }
Write-Host "`n$($total.passed) passed, $($total.failed) failed" -ForegroundColor $color
exit [int]($total.failed -gt 0)

# Bundles the app into one self-contained .html file with the CSS and JS
# inlined. Needed for anywhere that can only host a single file (a published
# page, emailing it to someone, dropping it on a USB stick).
#
#   powershell -ExecutionPolicy Bypass -File build-single-file.ps1
#
# Output: dist\mn-fitness-single.html
#
# The output deliberately omits <!doctype>, <html>, <head> and <body>, because
# the artifact host supplies that skeleton itself. Browsers open the file fine
# regardless — those tags are optional in HTML5.

$ErrorActionPreference = 'Stop'

$root    = $PSScriptRoot
$distDir = Join-Path $root 'dist'
$outFile = Join-Path $distDir 'mn-fitness-single.html'

function Read-Utf8($path) { [System.IO.File]::ReadAllText($path) }

New-Item -ItemType Directory -Force -Path $distDir | Out-Null

$html = Read-Utf8 (Join-Path $root 'index.html')
$css  = Read-Utf8 (Join-Path $root 'css\styles.css')

# Pull out the body's inner HTML; the head is rebuilt below.
$bodyMatch = [regex]::Match($html, '(?s)<body[^>]*>(.*?)</body>')
if (-not $bodyMatch.Success) { throw 'Could not find a <body> element in index.html' }
$body = $bodyMatch.Groups[1].Value

# Strip the external <script src> tags - those files get inlined instead.
$body = [regex]::Replace($body, '(?s)\s*<script\s+src="[^"]*"\s*></script>', '')

# Order matters: app.js reads constants defined by the others at load time.
$jsFiles = @('js\recipes.js', 'js\workouts.js', 'js\game.js', 'js\store.js', 'js\sync.js', 'js\app.js')

$blocks = foreach ($rel in $jsFiles) {
  $path = Join-Path $root $rel
  if (-not (Test-Path $path)) { throw "Missing source file: $rel" }
  $code = Read-Utf8 $path
  # A literal </script inside a string would terminate the inlined block early.
  if ($code -match '</script') { throw "$rel contains a literal '</script' and cannot be inlined safely" }
  "<script>`r`n/* ===== $rel ===== */`r`n$code`r`n</script>"
}

$doc = @"
<title>M &amp; N Fitness</title>
<style>
$css
</style>
$body
$($blocks -join "`r`n")
"@

# UTF-8 with no BOM - a BOM would surface as stray characters once the host
# wraps this fragment in its own document skeleton.
[System.IO.File]::WriteAllText($outFile, $doc, (New-Object System.Text.UTF8Encoding($false)))

$kb = [math]::Round((Get-Item $outFile).Length / 1KB, 1)
Write-Host "Built $outFile ($kb KB)"

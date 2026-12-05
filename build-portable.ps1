$ErrorActionPreference = 'Stop'

if ($env:OS -ne 'Windows_NT') {
  throw 'Paket portable ini hanya dapat dibuat di Windows.'
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$nodeExeCommand = Get-Command node.exe -ErrorAction Stop
$nodeExe = $nodeExeCommand.Source
$npmCmd = Join-Path (Split-Path -Parent $nodeExe) 'npm.cmd'
if (-not (Test-Path -LiteralPath $npmCmd)) {
  throw "npm.cmd tidak ditemukan di folder Node.js: $npmCmd"
}

$nodeArchitecture = (& $nodeExe -p 'process.arch').Trim()
if ($nodeArchitecture -ne 'x64') {
  throw "Paket Windows x64 membutuhkan Node.js x64; arsitektur yang ditemukan: $nodeArchitecture."
}
$nodeVersion = (& $nodeExe --version).Trim().TrimStart('v')

$cloudflaredCandidates = @()
if ($env:CLOUDFLARED_PATH) {
  $cloudflaredCandidates += $env:CLOUDFLARED_PATH
}
$programFilesX86 = [Environment]::GetEnvironmentVariable('ProgramFiles(x86)')
if (-not $programFilesX86) {
  $programFilesX86 = 'C:\Program Files (x86)'
}
$cloudflaredCandidates += (Join-Path $programFilesX86 'cloudflared\cloudflared.exe')
$cloudflaredCandidates += (Join-Path $env:ProgramFiles 'cloudflared\cloudflared.exe')
$cloudflaredCommand = Get-Command cloudflared.exe -ErrorAction SilentlyContinue
if ($cloudflaredCommand) {
  $cloudflaredCandidates += $cloudflaredCommand.Source
}
$cloudflaredPath = $cloudflaredCandidates |
  Where-Object { Test-Path -LiteralPath $_ } |
  Select-Object -First 1
if (-not $cloudflaredPath) {
  throw 'cloudflared.exe tidak ditemukan. Pasang Cloudflare Tunnel atau atur CLOUDFLARED_PATH.'
}

$requiredFiles = @(
  'server.js',
  'overlay.html',
  'control.html',
  'start.bat',
  'start-hidden.vbs',
  'package.json',
  'README.md',
  'LICENSE',
  'THIRD-PARTY-NOTICES.md',
  'PORTABLE-README.txt'
)
foreach ($file in $requiredFiles) {
  if (-not (Test-Path -LiteralPath (Join-Path $root $file))) {
    throw "File paket tidak ditemukan: $file"
  }
}

Write-Host "Memasang dependensi terkunci untuk Node.js v$nodeVersion..."
Push-Location $root
try {
  & $npmCmd ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) {
    throw "npm ci gagal dengan kode $LASTEXITCODE."
  }
} finally {
  Pop-Location
}

$stageRoot = Join-Path ([System.IO.Path]::GetTempPath()) "tiktok-chat-node-portable-$([guid]::NewGuid().ToString('N'))"
$packageRoot = Join-Path $stageRoot 'TikTokChatOverlay'
$licensesRoot = Join-Path $packageRoot 'licenses'
$distRoot = Join-Path $root 'dist'
$zipPath = Join-Path $distRoot 'TikTokChatOverlay-Windows-x64.zip'
New-Item -ItemType Directory -Path $packageRoot -Force | Out-Null
New-Item -ItemType Directory -Path $licensesRoot -Force | Out-Null
New-Item -ItemType Directory -Path $distRoot -Force | Out-Null

try {
  foreach ($file in $requiredFiles) {
    Copy-Item -LiteralPath (Join-Path $root $file) -Destination $packageRoot
  }
  $customCssPath = Join-Path $root 'custom.css'
  if (Test-Path -LiteralPath $customCssPath) {
    Copy-Item -LiteralPath $customCssPath -Destination $packageRoot
  }
  $assetsPath = Join-Path $root 'assets'
  if (Test-Path -LiteralPath $assetsPath -PathType Container) {
    Copy-Item -LiteralPath $assetsPath -Destination $packageRoot -Recurse
  }
  Copy-Item -LiteralPath (Join-Path $root 'node_modules') -Destination $packageRoot -Recurse
  Copy-Item -LiteralPath $nodeExe -Destination (Join-Path $packageRoot 'node.exe')
  Copy-Item -LiteralPath $cloudflaredPath -Destination (Join-Path $packageRoot 'cloudflared.exe')

  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-WebRequest `
    -Uri "https://raw.githubusercontent.com/nodejs/node/v$nodeVersion/LICENSE" `
    -OutFile (Join-Path $licensesRoot 'nodejs-LICENSE.txt') `
    -UseBasicParsing
  Invoke-WebRequest `
    -Uri 'https://raw.githubusercontent.com/cloudflare/cloudflared/master/LICENSE' `
    -OutFile (Join-Path $licensesRoot 'cloudflared-LICENSE.txt') `
    -UseBasicParsing

  Compress-Archive -Path $packageRoot -DestinationPath $zipPath -CompressionLevel Optimal -Force
  $zip = Get-Item -LiteralPath $zipPath
  Write-Host "Paket portable selesai: $($zip.FullName)"
  Write-Host ("Ukuran ZIP: {0:N1} MB" -f ($zip.Length / 1MB))
} finally {
  if (Test-Path -LiteralPath $stageRoot) {
    Remove-Item -LiteralPath $stageRoot -Recurse -Force
  }
}

$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$pythonPath = Join-Path $projectRoot '.venv/Scripts/python.exe'
$localNode = Join-Path $projectRoot 'tmp/runtime/node_modules/node/bin/node.exe'
$nodePath = if (Test-Path -LiteralPath $localNode) { $localNode } else { (Get-Command node).Source }
if (-not (Test-Path -LiteralPath $pythonPath)) { throw 'Сначала установите зависимости по README.md.' }
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'web/node_modules/next/dist/bin/next'))) { throw 'Выполните npm ci в папке web.' }
& $pythonPath (Join-Path $projectRoot 'setup.py')
$logFolder = Join-Path $projectRoot 'tmp'
New-Item -ItemType Directory -Force -Path $logFolder | Out-Null
if (-not (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process -FilePath $pythonPath -ArgumentList 'mcp-server/server.py' -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logFolder 'mcp.log') -RedirectStandardError (Join-Path $logFolder 'mcp-error.log')
}
if (-not (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)) {
  Start-Process -FilePath $nodePath -ArgumentList 'node_modules/next/dist/bin/next dev --hostname 127.0.0.1' -WorkingDirectory (Join-Path $projectRoot 'web') -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logFolder 'web.log') -RedirectStandardError (Join-Path $logFolder 'web-error.log')
}
Write-Host 'Склад: http://127.0.0.1:3000. Ollama должна быть запущена.'

# Запуск из папки проекта: powershell.exe -NoProfile -File .\INSTALL.ps1
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($tool in 'py.exe','node.exe','npm.cmd') {
        if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
            throw "Не найден $tool. Для установки нужны Python 3.14 с py, Node.js 24 с npm."
        }
    }

    Write-Host '1/3. Подготовка окружения Python'
    py.exe -3.14 -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw 'Не удалось создать окружение. Проверьте установку Python 3.14.' }

    Write-Host '2/3. Установка библиотек сервера и настройка проекта'
    .\.venv\Scripts\python.exe -m pip install -r .\mcp-server\requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка установки библиотек Python.' }
    .\.venv\Scripts\python.exe .\setup.py
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка настройки проекта.' }

    Write-Host '3/3. Установка зависимостей сайта'
    Push-Location .\web
    try {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'Ошибка npm ci. Проверьте Node.js 24 и подключение к интернету.' }
    } finally { Pop-Location }

    Write-Host 'Готово! Для запуска откройте START.cmd.' -ForegroundColor Green
} finally { Pop-Location }

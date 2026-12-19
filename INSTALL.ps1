# Запуск из папки проекта: powershell.exe -NoProfile -File .\INSTALL.ps1
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($tool in 'py.exe','node.exe','npm.cmd','ollama.exe') {
        if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
            throw "Не найден $tool. Для установки нужны Python 3.14 с py, Node.js 24 с npm и Ollama."
        }
    }

    Write-Host '1/4. Подготовка окружения Python'
    py.exe -3.14 -m venv .venv
    if ($LASTEXITCODE -ne 0) { throw 'Не удалось создать окружение. Проверьте установку Python 3.14.' }

    Write-Host '2/4. Установка библиотек сервера и настройка проекта'
    .\.venv\Scripts\python.exe -m pip install -r .\mcp-server\requirements.txt
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка установки библиотек Python.' }
    .\.venv\Scripts\python.exe .\setup.py
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка настройки проекта.' }

    Write-Host '3/4. Установка зависимостей сайта'
    Push-Location .\web
    try {
        npm.cmd ci
        if ($LASTEXITCODE -ne 0) { throw 'Ошибка npm ci. Проверьте Node.js 24 и подключение к интернету.' }
    } finally { Pop-Location }

    Write-Host '4/4. Проверка модели Ollama'
    $models = ollama.exe list
    if ($LASTEXITCODE -ne 0) { throw 'Запустите Ollama и повторите установку.' }
    if (-not ($models -match '^qwen2\.5:1\.5b\s')) {
        ollama.exe pull qwen2.5:1.5b
        if ($LASTEXITCODE -ne 0) { throw 'Не удалось скачать модель. Проверьте подключение к интернету.' }
    }
    Write-Host 'Готово! Для запуска откройте START.cmd.' -ForegroundColor Green
} finally { Pop-Location }

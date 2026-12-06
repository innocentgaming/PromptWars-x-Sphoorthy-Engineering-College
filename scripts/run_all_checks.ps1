# Run all ScamShield AI verification checks
$ErrorActionPreference = "Stop"

Write-Host "=== 1. Backend Pytest + Coverage ==="
Push-Location "$PSScriptRoot\..\backend"
.venv\Scripts\python.exe -m pytest -v --cov=app --cov-report=term-missing
.venv\Scripts\python.exe -m ruff check app
Pop-Location

Write-Host "=== 2. Frontend Build, Lint & Unit/A11y Tests ==="
Push-Location "$PSScriptRoot\..\frontend"
npm run build
npm run lint
npm test
Pop-Location

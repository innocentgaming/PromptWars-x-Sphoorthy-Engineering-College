# Run all ScamShield AI verification checks and emit JSON + Markdown reports
$ErrorActionPreference = "Continue"
$Root = Resolve-Path "$PSScriptRoot\.."
$ReportJsonPath = Join-Path $env:TEMP "scamshield_quality_report.json"
$ReportMdPath = Join-Path $env:TEMP "scamshield_quality_report.md"

$Results = @()
$AnyFailed = $false

function Invoke-Gate {
    param(
        [string]$Name,
        [string]$WorkDir,
        [scriptblock]$Command
    )
    Write-Host "=== $Name ==="
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    Push-Location $WorkDir
    & $Command
    $code = $LASTEXITCODE
    Pop-Location
    $sw.Stop()
    $status = if ($code -eq 0) { "PASS" } else { "FAIL" }
    if ($code -ne 0) { $script:AnyFailed = $true }
    $script:Results += [PSCustomObject]@{
        gate = $Name
        status = $status
        exit_code = $code
        duration_sec = [math]::Round($sw.Elapsed.TotalSeconds, 2)
    }
    Write-Host "[$status] $Name ($($sw.Elapsed.TotalSeconds.ToString('F2'))s)`n"
}

Invoke-Gate -Name "Backend Ruff Lint" -WorkDir "$Root\backend" -Command {
    .venv\Scripts\python.exe -m ruff check app ../ml
}

Invoke-Gate -Name "Backend Mypy Type Check" -WorkDir "$Root\backend" -Command {
    .venv\Scripts\python.exe -m mypy app
}

Invoke-Gate -Name "Git Secret Scan" -WorkDir "$Root" -Command {
    $hits = git grep -nE "AIza[0-9A-Za-z_-]{35}|sk-[0-9A-Za-z]{32,}|AKIA[0-9A-Z]{16}|AQ\.[A-Za-z0-9_-]{20,}" -- . ":(exclude)scripts/run_all_checks.ps1"
    if ($hits) {
        Write-Host $hits
        $global:LASTEXITCODE = 1
    } else {
        Write-Host "No hardcoded secrets found in tracked files."
        $global:LASTEXITCODE = 0
    }
}

Invoke-Gate -Name "Backend Pytest + Coverage" -WorkDir "$Root\backend" -Command {
    .venv\Scripts\python.exe -m pytest -v --cov=app --cov-report=term-missing
}

Invoke-Gate -Name "Backend Dependency Audit (pip-audit)" -WorkDir "$Root\backend" -Command {
    .venv\Scripts\python.exe -m pip_audit -r requirements.txt
}

Invoke-Gate -Name "ML Held-Out Evaluation" -WorkDir "$Root" -Command {
    .\backend\.venv\Scripts\python.exe ml\evaluation\evaluate_model.py
}

Invoke-Gate -Name "Frontend ESLint" -WorkDir "$Root\frontend" -Command {
    npm run lint
}

Invoke-Gate -Name "Frontend TypeScript + Production Build" -WorkDir "$Root\frontend" -Command {
    npm run build
}

Invoke-Gate -Name "Frontend Vitest + Axe A11y" -WorkDir "$Root\frontend" -Command {
    npm test -- --run
}

Invoke-Gate -Name "Playwright E2E Suite" -WorkDir "$Root\frontend" -Command {
    npx playwright test
}

$ReportObj = [PSCustomObject]@{
    generated_at = (Get-Date).ToString("o")
    overall_status = if ($AnyFailed) { "FAIL" } else { "PASS" }
    gates = $Results
}
$ReportObj | ConvertTo-Json -Depth 4 | Set-Content -Path $ReportJsonPath -Encoding UTF8

$MdLines = @(
    "# ScamShield AI Quality Gate Report",
    "",
    "- **Generated:** $($ReportObj.generated_at)",
    "- **Overall Status:** $($ReportObj.overall_status)",
    "",
    "| Gate | Status | Exit Code | Duration (s) |",
    "|---|---|---:|---:|"
)
foreach ($r in $Results) {
    $MdLines += "| $($r.gate) | $($r.status) | $($r.exit_code) | $($r.duration_sec) |"
}
$MdLines | Set-Content -Path $ReportMdPath -Encoding UTF8

Write-Host "Reports written to:`n - $ReportJsonPath`n - $ReportMdPath"
if ($AnyFailed) { exit 1 } else { exit 0 }

# ============================================================
#  Kobo Open Banking — one-click dev launcher
#  Run this from the kobo_Banking root folder:
#      .\start.ps1
# ============================================================

Write-Host ""
Write-Host "  ██╗  ██╗ ██████╗ ██████╗  ██████╗ " -ForegroundColor Green
Write-Host "  ██║ ██╔╝██╔═══██╗██╔══██╗██╔═══██╗" -ForegroundColor Green
Write-Host "  █████╔╝ ██║   ██║██████╔╝██║   ██║" -ForegroundColor Green
Write-Host "  ██╔═██╗ ██║   ██║██╔══██╗██║   ██║" -ForegroundColor Green
Write-Host "  ██║  ██╗╚██████╔╝██████╔╝╚██████╔╝" -ForegroundColor Green
Write-Host "  ╚═╝  ╚═╝ ╚═════╝ ╚═════╝  ╚═════╝ " -ForegroundColor Green
Write-Host ""
Write-Host "  Open Banking Platform — Career Quest Lagos 2026" -ForegroundColor Cyan
Write-Host "  ─────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""

$root     = Split-Path -Parent $MyInvocation.MyCommand.Path
$backend  = Join-Path $root "kobo_backend"
$frontend = Join-Path $root "kobo_frontend"

# ── Locate Python inside the backend venv ──────────────────────────────────
$venvPython = Join-Path $backend ".venv\Scripts\python.exe"
if (-not (Test-Path $venvPython)) {
    $venvPython = Join-Path $root ".venv\Scripts\python.exe"
}
if (-not (Test-Path $venvPython)) {
    Write-Host "  [ERROR] Python venv not found. Run setup first:" -ForegroundColor Red
    Write-Host "          cd kobo_backend" -ForegroundColor Yellow
    Write-Host "          python -m venv .venv" -ForegroundColor Yellow
    Write-Host "          .venv\Scripts\pip install -r requirements.txt" -ForegroundColor Yellow
    exit 1
}

# ── Locate npm ──────────────────────────────────────────────────────────────
$npm = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npm) {
    Write-Host "  [ERROR] npm not found. Install Node.js from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# ── Apply any pending database migrations ──────────────────────────────────
Write-Host "  [1/3] Applying database migrations..." -ForegroundColor Cyan
& $venvPython (Join-Path $backend "manage.py") migrate --run-syncdb 2>&1 | ForEach-Object {
    if ($_ -match "^(Applying|Running|OK)") { Write-Host "        $_" -ForegroundColor DarkGray }
}
Write-Host "        Done." -ForegroundColor Green

# ── Start Django backend in a new terminal window ──────────────────────────
Write-Host "  [2/3] Starting Django backend on http://127.0.0.1:8000 ..." -ForegroundColor Cyan
$backendCmd = "& '$venvPython' manage.py runserver 127.0.0.1:8000"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backend'; $backendCmd" -WindowStyle Normal

Start-Sleep -Seconds 3

# ── Start Vite frontend in a new terminal window ───────────────────────────
Write-Host "  [3/3] Starting Vite frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontend'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 4

# ── Open the app in the default browser ────────────────────────────────────
Write-Host ""
Write-Host "  ✓ Both servers are starting up." -ForegroundColor Green
Write-Host "  Opening http://localhost:5173 in your browser..." -ForegroundColor Cyan
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "  ─────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host "  Backend  →  http://127.0.0.1:8000/api/v1" -ForegroundColor White
Write-Host "  Frontend →  http://localhost:5173" -ForegroundColor White
Write-Host "  Admin    →  http://127.0.0.1:8000/admin/" -ForegroundColor White
Write-Host "  ─────────────────────────────────────────────────" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Close the two terminal windows to stop the servers." -ForegroundColor DarkGray
Write-Host ""

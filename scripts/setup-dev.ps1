#================================================================
# Script di setup ambiente di sviluppo per il progetto Teatro
#================================================================
# Descrizione:
# Questo script PowerShell prepara l'ambiente di sviluppo per
# l'applicazione web di prenotazioni teatrali.
# - Verifica/Installa prerequisiti (git, Node.js, Python, Docker)
# - Crea template .env con le variabili necessarie
# - Installa dipendenze e avvia backend e frontend in finestre separate
# - (Opzionale) Avvia PostgreSQL via Docker e esegue le migrazioni Prisma
# - Fornisce comandi per eseguire test e Storybook
# - Suggerisce i modelli OpenRouter gratuiti da utilizzare
#
# Nota: Lo script è progettato per essere non distruttivo.
#       Non sovrascrive file esistenti (es. .env, .gitignore, .dockerignore).
#================================================================

# Impedisce l'esecuzione accidentale di comandi pericolosi
Set-StrictMode -Version Latest

# Funzione di logging con colore
function Write-Log {
    param(
        [string]$Message,
        [string]$Color = 'White'
    )
    Write-Host $Message -ForegroundColor $Color
}

# Funzione per controllare se un comando è disponibile
function Test-CommandExists {
    param([string]$Command)
    return (Get-Command $Command -ErrorAction SilentlyContinue) -ne $null
}

#================================================================
# 1. Verifica presenza di Git (richiesto)
#================================================================
if (-Not (Test-CommandExists git)) {
    Write-Log "Git non trovato. Installare Git prima di proseguire." 'Red'
    exit 1
} else {
    Write-Log "Git trovato." 'Green'
}

#================================================================
# 2. Installazione di Node.js e Python tramite Winget (se mancanti)
#================================================================
function Install-IfMissing {
    param(
        [string]$Name,
        [string]$WingetId
    )
    if (-Not (Test-CommandExists $Name)) {
        Write-Log "Installazione di $Name via Winget..." 'Cyan'
        winget install --id=$WingetId -e --silent
        if (Test-CommandExists $Name) {
            Write-Log "$Name installato con successo." 'Green'
        } else {
            Write-Log "Errore nell'installazione di $Name." 'Red'
        }
    } else {
        Write-Log "$Name già presente." 'Green'
    }
}

# Node.js (usa il pacchetto OpenJS.NodeJS.LTS)
Install-IfMissing -Name "node" -WingetId "OpenJS.NodeJS.LTS"
# Python (usa il pacchetto Python.Python.3)
Install-IfMissing -Name "python" -WingetId "Python.Python.3"

#================================================================
# 3. Controllo Docker (opzionale, solo avviso)
#================================================================
if (-Not (Test-CommandExists docker)) {
    Write-Log "Docker non trovato o non in PATH. Se si desidera usare Docker per PostgreSQL, installare Docker Desktop." 'Yellow'
} else {
    Write-Log "Docker disponibile." 'Green'
    # Verifica se il daemon è in esecuzione
    $dockerInfo = docker info 2>$null
    if (-Not $dockerInfo) {
        Write-Log "Docker sembra essere installato ma il daemon non è in esecuzione. Avviare Docker Desktop prima di usare le funzioni Docker." 'Yellow'
    } else {
        Write-Log "Docker daemon in esecuzione." 'Green'
    }
}

#================================================================
# 4. Directory di lavoro e placeholder per clonare il repo
#================================================================
$repoRoot = Get-Location
Write-Log "Repository radice: $repoRoot" 'Cyan'

# Placeholder: l'utente deve sostituire l'URL reale
# git clone <REPO_URL> .
# Non eseguiamo automaticamente il clone per evitare sovrascritture.

#================================================================
# 5. Creazione cartella scripts (se non esiste) e verifica presenza script
#================================================================
$scriptsDir = Join-Path $repoRoot 'scripts'
if (-Not (Test-Path $scriptsDir)) {
    New-Item -ItemType Directory -Path $scriptsDir | Out-Null
    Write-Log "Creata cartella $scriptsDir" 'Green'
} else {
    Write-Log "Cartella $scriptsDir già esistente." 'Green'
}

#================================================================
# 6. Creazione template .env (se mancante)
#================================================================
$envFile = Join-Path $repoRoot '.env'
if (-Not (Test-Path $envFile)) {
    Write-Log "Creazione file .env template..." 'Cyan'
    @"
# Variabili d'ambiente per il progetto Teatro
# NON COMMETTERE QUESTO FILE
# Aggiungere .env al .gitignore e al .dockerignore

# Chiave API OpenRouter (usa modello gratuito nemotron-3-super-120b-a12b per evitare consumo credito)
OPENROUTER_API_KEY=your_openrouter_api_key_here

# Chiave segreta Stripe (ambiente di test)
STRIPE_KEY=your_stripe_secret_key_here

# Stringa di connessione PostgreSQL
# Esempio: postgresql://usuario:password@localhost:5432/teatro
DATABASE_URL=postgresql://teatro:esempio@localhost:5432/teatro

# URL del backend (usato dal frontend)
API_URL=http://localhost:5000

# URL del backend per Vite (variabile VITE_* viene esposta al frontend)
VITE_API_URL=http://localhost:5000
"@ | Set-Content -Path $envFile -Encoding UTF8
    Write-Log "File .env creato. Modificarlo con le proprie chiavi." 'Green'
} else {
    Write-Log "File .env già esistente. Lasciato invariato per non sovrascrivere le configurazioni." 'Yellow'
}

#================================================================
# 7. Garantire presenza di .gitignore e .dockerignore (se mancanti)
#================================================================
function Ensure-IgnoreFile {
    param(
        [string]$Path,
        [string[]]$LinesToAdd
    )
    if (-Not (Test-Path $Path)) {
        Write-Log "Creazione $Path..." 'Cyan'
        $LinesToAdd | Set-Content -Path $Path -Encoding UTF8
        Write-Log "$Path creato." 'Green'
    } else {
        # Aggiungi solo le linee mancanti
        $existing = Get-Content $Path -ErrorAction SilentlyContinue
        $toAdd = $LinesToAdd | Where-Object { $_ -notin $existing }
        if ($toAdd) {
            Write-Log "Aggiunta di linee mancanti a $Path..." 'Cyan'
            $toAdd | Add-Content -Path $Path
            Write-Log "Linee aggiunte a $Path." 'Green'
        } else {
            Write-Log "$Path già aggiornato." 'Green'
        }
    }
}

$gitIgnoreLines = @(
    "# Dependencies",
    "node_modules/",
    "npm-debug.log*",
    "yarn-debug.log*",
    "yarn-error.log*",
    "pnp**",
    ".pnp.js",
    "",
    "# Build outputs",
    "dist/",
    "build/",
    ".coverage/",
    ".nyc_output/",
    "",
    "# Environment",
    ".env",
    ".env.*",
    "",
    "# Misc",
    ".DS_Store",
    "Thumbs.db"
)

$dockerIgnoreLines = @(
    "# Dependencies",
    "node_modules/",
    "npm-debug.log*",
    "yarn-debug.log*",
    "yarn-error.log*",
    "pnp**",
    ".pnp.js",
    "",
    "# Build outputs",
    "dist/",
    "build/",
    "",
    "# Environment",
    ".env",
    ".env.*",
    "",
    "# Misc",
    ".DS_Store",
    "Thumbs.db"
)

Ensure-IgnoreFile -Path (Join-Path $repoRoot '.gitignore') -LinesToAdd $gitIgnoreLines
Ensure-IgnoreFile -Path (Join-Path $repoRoot '.dockerignore') -LinesToAdd $dockerIgnoreLines

#================================================================
# 8. Funzione per avviare un processo in finestra separata
#================================================================
function Start-DevProcess {
    param(
        [string]$WorkingDir,
        [string]$Command,
        [string[]]$Arguments,
        [string]$WindowTitle
    )
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $Command
    $psi.Arguments = ($Arguments -join ' ')
    $psi.WorkingDirectory = $WorkingDir
    $psi.CreateNoWindow = $false
    $psi.UseShellExecute = $true
    # Titolo finestra (funziona su Windows 10+)
    $psi.WindowTitle = $WindowTitle
    [System.Diagnostics.Process]::Start($psi) | Out-Null
}

#================================================================
# 9. Backend: installazione dipendenze e avvio in sviluppo
#================================================================
$backendDir = Join-Path $repoRoot 'backend'
if (Test-Path $backendDir) {
    Write-Log "Backend directory trovata: $backendDir" 'Cyan'
    Write-Log "Installazione dipendenze backend..." 'Cyan'
    Push-Location $backendDir
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Log "Dipendenze backend installate." 'Green'
        Write-Log "Avvio backend in modalità sviluppo (http://localhost:5000)..." 'Green'
        Start-DevProcess -WorkingDir $pwd -Command 'npm' -Arguments @('run','dev') -WindowTitle 'Teatro Backend'
        Pop-Location
    } else {
        Write-Log "Errore durante l'installazione delle dipendenze backend." 'Red'
        Pop-Location
    }
} else {
    Write-Log "Cartella backend non trovata. Saltare il setup del backend." 'Yellow'
}

#================================================================
# 10. Frontend: installazione dipendenze e avvio in sviluppo
#================================================================
$frontendDir = Join-Path $repoRoot 'frontend'
if (Test-Path $frontendDir) {
    Write-Log "Frontend directory trovata: $frontendDir" 'Cyan'
    Write-Log "Installazione dipendenze frontend..." 'Cyan'
    Push-Location $frontendDir
    npm install
    if ($LASTEXITCODE -eq 0) {
        Write-Log "Dipendenze frontend installate." 'Green'
        Write-Log "Avvio frontend in modalità sviluppo (Vite su http://localhost:5173)..." 'Green'
        Start-DevProcess -WorkingDir $pwd -Command 'npm' -Arguments @('run','dev') -WindowTitle 'Teatro Frontend'
        Pop-Location
    } else {
        Write-Log "Errore durante l'installazione delle dipendenze frontend." 'Red'
        Pop-Location
    }
} else {
    Write-Log "Cartella frontend non trovata. Saltare il setup del frontend." 'Yellow'
}

#================================================================
# 11. Database (PostgreSQL) via Docker + migrazioni Prisma (se Docker disponibile)
#================================================================
if (Test-CommandExists docker) {
    $dockerInfo = docker info 2>$null
    if ($dockerInfo) {
        Write-Log "Avvio servizi Docker (PostgreSQL) con docker-compose..." 'Cyan'
        # Assumiamo che esista un docker-compose.yml nella radice
        $composeFile = Join-Path $repoRoot 'docker-compose.yml'
        if (Test-Path $composeFile) {
            docker-compose up -d
            if ($LASTEXITCODE -eq 0) {
                Write-Log "Container avviati. Attesa 10 secondi per il pronto del database..." 'Yellow'
                Start-Sleep -Seconds 10
                Write-Log "Esecuzione migrazioni Prisma dentro il container backend..." 'Cyan'
                # Esegui le migrazioni nel servizio chiamato 'backend' (adeguare se necessario)
                docker-compose exec backend npx prisma migrate deploy
                if ($LASTEXITCODE -eq 0) {
                    Write-Log "Migrazioni Prisma completate." 'Green'
                } else {
                    Write-Log "Errore durante l'esecuzione delle migrazioni Prisma." 'Red'
                }
            } else {
                Write-Log "Errore nell'avvio di docker-compose." 'Red'
            }
        } else {
            Write-Log "File docker-compose.yml non trovato. Saltare avvio Docker." 'Yellow'
        }
    } else {
        Write-Log "Docker daemon non in esecuzione. Saltare avvio container." 'Yellow'
    }
} else {
    Write-Log "Docker non disponibile. Saltare setup database via Docker." 'Yellow'
}

#================================================================
# 12. Indicazioni per test e Storybook
#================================================================
Write-Log "`n=== INDICAZIONI PER TEST E STORYBOOK ===" 'Cyan'
Write-Log "Per eseguire i test unitari del backend:" 'Yellow'
Write-Log "   cd backend && npm run test:unit" 'Yellow'
Write-Log "Per eseguire i test e2e di Playwright (frontend):" 'Yellow'
Write-Log "   cd frontend && npx playwright test" 'Yellow'
Write-Log "Per avviare Storybook (verifica UI/UX):" 'Yellow'
Write-Log "   cd frontend && npm run storybook" 'Yellow'

#================================================================
# 13. Suggerimenti sui modelli OpenRouter gratuiti
#================================================================
Write-Log "`n=== SUGGERIMENTI OPENROUTER ===" 'Cyan'
Write-Log "Nel codice che chiama l'API OpenRouter, preferire i seguenti modelli gratuiti:" 'Yellow'
Write-Log "  - nemotron-3-super-120b-a12b   (consigliato, non consuma credito)" 'Yellow'
Write-Log "  - mistralai/mixtral-8x7b-instruct" 'Yellow'
Write-Log "  - google/gemma-7b-it" 'Yellow'
Write-Log "Esempio di utilizzo in JavaScript:" 'Yellow'
Write-Log "   const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {" 'Yellow'
Write-Log "       method: 'POST'," 'Yellow'
Write-Log "       headers: { 'Authorization': 'Bearer ' + process.OPENROUTER_API_KEY, 'Content-Type': 'application/json' }," 'Yellow'
Write-Log "       body: JSON.stringify({ model: 'nemotron-3-super-120b-a12b', messages: [...] })" 'Yellow'
Write-Log "   });" 'Yellow'

#================================================================
# 14. Messaggio di conclusione
#================================================================
Write-Log "`n=== SETUP COMPLETATO ===" 'Green'
Write-Log "Se tutti i servizi sono avviati, aprire:" 'Green'
Write-Log "  Backend API:   http://localhost:5000" 'Green'
Write-Log "  Frontend:      http://localhost:5173" 'Green'
Write-Log "Ricordare di creare un Pull Request eventualmente dopo aver testato le modifiche." 'Green'
exit 0
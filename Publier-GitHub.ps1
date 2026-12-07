[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_.-]*$')]
    [string]$Depot = 'tantsaha-miombona',
    [ValidateNotNullOrEmpty()]
    [string]$Message = 'Publier Tantsaha Miombona V11'
)

$ErrorActionPreference = 'Stop'
$owner = 'TakssGit'
$remoteUrl = "https://github.com/$owner/$Depot.git"
$settingsUrl = "https://github.com/$owner/$Depot/settings/pages"
$actionsUrl = "https://github.com/$owner/$Depot/actions"
$expectedUrl = "https://$($owner.ToLowerInvariant()).github.io/$Depot/"
if ($Depot -ieq "$owner.github.io") { $expectedUrl = "https://$($owner.ToLowerInvariant()).github.io/" }

function Invoke-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) {
        throw "Git a echoue. Verifiez le message Git ci-dessus."
    }
}

Get-Command git -ErrorAction Stop | Out-Null
Push-Location -LiteralPath $PSScriptRoot
try {
    foreach ($file in @('package.json', '.github/workflows/pages.yml', '.gitignore')) {
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) {
            throw "Fichier absent : $file. Extrayez le ZIP en entier."
        }
    }

    if (-not (Test-Path -LiteralPath '.git')) {
        Invoke-Git init -b main
    }
    $branch = Invoke-Git branch --show-current
    if ($branch -ne 'main') {
        throw "Ouvrez le projet sur la branche main avant de relancer."
    }
    $remotes = @(Invoke-Git remote)
    if ('origin' -in $remotes) {
        $fetchUrl = Invoke-Git remote get-url origin
        $pushUrls = @(Invoke-Git remote get-url --push --all origin)
        if ($fetchUrl -ne $remoteUrl -or $pushUrls.Count -ne 1 -or $pushUrls[0] -ne $remoteUrl) {
            throw "L'origine existante doit pointer vers $remoteUrl."
        }
    } else {
        Invoke-Git remote add origin $remoteUrl
    }

    Invoke-Git fetch origin
    $remoteMain = @(Invoke-Git branch -r --list origin/main)
    if ($remoteMain.Count -gt 0) {
        & git merge-base --is-ancestor origin/main HEAD 2>$null
        if ($LASTEXITCODE -ne 0) {
            throw "Le depot distant contient des commits absents du dossier. Clonez-le ou integrez-les avant de relancer."
        }
    } elseif (@(Invoke-Git branch -r).Count -gt 0) {
        throw "Le depot distant contient deja une autre branche. Utilisez un depot vide ou configurez sa branche main."
    }

    $alreadyStaged = @(Invoke-Git diff --cached --name-only)
    if ($alreadyStaged.Count -gt 0) {
        throw "L'index Git contient des changements prepares. Validez ou retirez-les avant de relancer."
    }

    $paths = @('.github', '.gitignore', 'src', 'public', 'services', 'tests',
        'index.html', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts',
        'documentation', 'README.md', 'ACCES-DEMONSTRATION.md', 'PUBLICATION-GITHUB.md', 'Publier-GitHub.ps1',
        'OUVRIR_DEMO_V11.bat', 'OUVRIR_TANTSAHA_V11.bat')
    Invoke-Git var GIT_AUTHOR_IDENT | Out-Null
    Invoke-Git var GIT_COMMITTER_IDENT | Out-Null
    Invoke-Git add -- @paths
    $forbidden = @(Invoke-Git ls-files | Where-Object {
        $_ -match '(^|/)(node_modules|data|data-demo|dist|dist-pages)(/|$)|(^|/)\.env(\.|$)|\.(sqlite[^/]*|db(-[^/]*)?|zip|log)$'
    })
    if ($forbidden.Count -gt 0) {
        throw "Fichiers exclus deja suivis par Git : $($forbidden -join ', ')."
    }

    if (@(Invoke-Git diff --cached --name-only).Count -gt 0) {
        Invoke-Git commit -m $Message
    }
    Invoke-Git push --set-upstream origin main

    Write-Host "Parametres Pages : $settingsUrl"
    Write-Host "Suivi du deploiement : $actionsUrl"
    Write-Host "Lien attendu apres le deploiement : $expectedUrl"
} finally {
    Pop-Location
}

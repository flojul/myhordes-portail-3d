@echo off
rem Met a jour le Portail 3D installe a la main (dossier "portail-3d-myhordes" pose a cote de ce fichier).
rem Il telecharge la derniere version sur GitHub, verifie son empreinte, puis remplace le contenu du dossier.
setlocal
set "MAJ_ICI=%~dp0"
set "MAJ_FICHIER=%~f0"
powershell -NoProfile -ExecutionPolicy Bypass -Command "$t = [IO.File]::ReadAllText($env:MAJ_FICHIER); & ([scriptblock]::Create($t.Substring($t.LastIndexOf('#' + 'SCRIPT'))))"
echo.
pause
exit /b
#SCRIPT
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$tmp = Join-Path $env:TEMP ('portail3d-' + [guid]::NewGuid().ToString('N'))
function Lit($d) { $f = Join-Path $d 'manifest.json'; if (Test-Path -LiteralPath $f) { $m = [IO.File]::ReadAllText($f) | ConvertFrom-Json; if ($m.name -like 'Portail 3D pour MyHordes*') { return $m } } }
try {
  $cible = 'portail-3d-myhordes', 'extension-prete' | ForEach-Object { Join-Path $env:MAJ_ICI $_ } | Where-Object { Lit $_ } | Select-Object -First 1
  if (-not $cible) { throw 'Dossier "portail-3d-myhordes" introuvable a cote de ce fichier.' }
  $ici = [version](Lit $cible).version
  $r = Invoke-RestMethod -UseBasicParsing -Uri 'https://api.github.com/repos/flojul/myhordes-portail-3d/releases/latest' -Headers @{ 'User-Agent' = 'portail-3d-maj' }
  $neuve = [version]$r.tag_name.TrimStart('v')
  Write-Host "Version installee : $ici    Derniere version : $neuve"
  if ($neuve -le $ici) { Write-Host 'Rien a faire, tout est a jour.' -ForegroundColor Green; return }
  $a = $r.assets | Where-Object { $_.name -eq "portail-3d-myhordes-$neuve.zip" } | Select-Object -First 1
  if (-not $a -or $a.digest -notlike 'sha256:*') { throw 'Fichier ou empreinte absents de la page des versions.' }
  New-Item -ItemType Directory -Path $tmp | Out-Null; $zip = Join-Path $tmp 'maj.zip'
  Write-Host ('Telechargement ({0} Mo)...' -f [math]::Round($a.size / 1MB)); Invoke-WebRequest -UseBasicParsing -Uri $a.browser_download_url -OutFile $zip
  $flux = [IO.File]::OpenRead($zip); try { $h = -join ([Security.Cryptography.SHA256]::Create().ComputeHash($flux) | ForEach-Object { $_.ToString('x2') }) } finally { $flux.Dispose() }
  if ($h -ne $a.digest.Substring(7)) { throw 'Le fichier recu est abime : rien n''a ete change.' }
  Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::ExtractToDirectory($zip, (Join-Path $tmp 'neuf')); $src = Join-Path $tmp 'neuf\portail-3d-myhordes'
  $m = Lit $src; if (-not $m -or [version]$m.version -ne $neuve) { throw 'Contenu inattendu : rien n''a ete change.' }
  robocopy $src $cible /MIR /R:3 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw 'Copie incomplete. Fermez Chrome, puis relancez ce fichier.' }
  Write-Host "Version $neuve installee." -ForegroundColor Green
  Write-Host 'Dernier geste : sur chrome://extensions, cliquez la fleche ronde du portail, puis rechargez la page du jeu.'
} catch { Write-Host ('Mise a jour impossible : ' + $_.Exception.Message) -ForegroundColor Red }
finally { if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Recurse -Force } }

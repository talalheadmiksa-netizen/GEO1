<# Simple deploy script
   - Builds the Angular app in `najm-angular`
   - Uploads `dist/najm-geolocator-ui/browser` to the Static Web App

   Usage:
     .\deploy-azure-staticwebapp.ps1 -PublishToken "<token>"
     or set environment variable PUBLISH_TOKEN and run without args
 #>

param(
    [string]$PublishToken = $env:PUBLISH_TOKEN,
    [string]$ResourceGroup = 'e-amanah-poc',
    [string]$StaticAppName = 'NajmWeb',
    [string]$SourceFolder = 'najm-angular',
    [string]$AngularProject = 'najm-geolocator-ui',
    [string]$Configuration = 'production'
)

Set-StrictMode -Version Latest

function Exit-WithError([string]$msg, [int]$code = 1) {
    Write-Error $msg
    exit $code
}

Write-Host "Deploy: building '$SourceFolder' and uploading to '$StaticAppName'"

if (-not $PublishToken) { Exit-WithError 'Publish token required. Provide -PublishToken or set PUBLISH_TOKEN env var.' }

# Verify source folder exists
if (-not (Test-Path $SourceFolder)) { Exit-WithError "Source folder '$SourceFolder' not found. Run from repo root." }

# Build
Push-Location $SourceFolder
Write-Host 'Running npm ci...'
npm ci
if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'npm ci failed' }

Write-Host 'Running npm run build...'
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host 'npm build failed; trying npx ng build fallback...'
    npx ng build $AngularProject --configuration $Configuration --output-path "dist/$AngularProject/browser" --base-href /
    if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'ng build failed' }
}
Pop-Location

# Resolve dist folder (explicit preferred)
$repoRoot = (Get-Location).Path
$explicit = Join-Path (Join-Path $repoRoot $SourceFolder) 'dist\najm-geolocator-ui\browser'
if (Test-Path $explicit) { $absDist = $explicit } else {
    $distRoot = Join-Path (Join-Path $repoRoot $SourceFolder) 'dist'
    if (-not (Test-Path $distRoot)) { Exit-WithError "No 'dist' directory found under '$SourceFolder'" }
    $index = Get-ChildItem -Path $distRoot -Recurse -Filter 'index.html' -File -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($index) { $absDist = $index.Directory.FullName } else { $absDist = $distRoot }
}

Write-Host "Build output: $absDist"

# Try az staticwebapp upload first
az staticwebapp upload --help > $null 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host 'Uploading with az staticwebapp upload...'
    az staticwebapp upload --name $StaticAppName --resource-group $ResourceGroup --source "$absDist" --token $PublishToken
    if ($LASTEXITCODE -eq 0) { Write-Host 'Upload succeeded.'; exit 0 } else { Exit-WithError 'az staticwebapp upload failed' }
}

Write-Host 'az upload not available — falling back to Static Web Apps CLI (npx)'
npx @azure/static-web-apps-cli deploy --app-location "$absDist" --app-name "$StaticAppName" --deployment-token "$PublishToken" --verbose
if ($LASTEXITCODE -eq 0) { Write-Host 'Upload succeeded via swa CLI.'; exit 0 } else {
    Write-Host "See logs: $env:USERPROFILE\.swa\deploy\"
    Exit-WithError 'Fallback deploy failed. Check SWA logs.'
}

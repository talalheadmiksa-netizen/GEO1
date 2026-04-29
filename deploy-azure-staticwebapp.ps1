<# Minimal deploy script
   - Builds the Angular app in `najm-angular`
   - Uploads the built artifact `dist/najm-geolocator-ui/browser` to Azure Static Web App

   Usage:
     .\deploy-azure-staticwebapp.ps1 -PublishToken "<token>"
     or set environment variable PUBLISH_TOKEN and run without args
 #>

param(
    [string]$PublishToken = $env:PUBLISH_TOKEN,
    [string]$ResourceGroup = 'NajmPOC-RG',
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

# Build
if (-not (Test-Path $SourceFolder)) { Exit-WithError "Source folder '$SourceFolder' not found." }
Push-Location $SourceFolder
Write-Host 'Installing dependencies...'
npm ci
if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'npm ci failed' }

Write-Host 'Building (production)...'
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Host 'Build failed; attempting npx fallback...'
    npx ng build $AngularProject --configuration $Configuration --output-path "dist/$AngularProject/browser" --base-href /
    if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'ng build failed' }
}
Pop-Location

# Resolve artifact
$repoRoot = (Get-Location).Path
$explicit = Join-Path (Join-Path $repoRoot $SourceFolder) 'dist\najm-geolocator-ui\browser'
if (Test-Path $explicit) { $absDist = $explicit } else {
    $distRoot = Join-Path (Join-Path $repoRoot $SourceFolder) 'dist'
    if (-not (Test-Path $distRoot)) { Exit-WithError "No 'dist' directory found under '$SourceFolder'" }
    $index = Get-ChildItem -Path $distRoot -Recurse -Filter 'index.html' -File -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($index) { $absDist = $index.Directory.FullName } else { $absDist = $distRoot }
}

Write-Host "Artifact: $absDist"

# Upload using az if available, otherwise use npx swa CLI
az staticwebapp upload --help > $null 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host 'Uploading with az staticwebapp upload...'
    az staticwebapp upload --name $StaticAppName --resource-group $ResourceGroup --source "$absDist" --token $PublishToken
    if ($LASTEXITCODE -eq 0) { Write-Host 'Upload succeeded.'; exit 0 } else { Exit-WithError 'az staticwebapp upload failed' }
}

Write-Host 'az upload not available — falling back to swa CLI (npx)'
npx @azure/static-web-apps-cli deploy --app-location "$absDist" --app-name "$StaticAppName" --deployment-token "$PublishToken"
if ($LASTEXITCODE -eq 0) { Write-Host 'Upload succeeded (swa CLI).'; exit 0 } else { Exit-WithError 'Fallback deploy failed' }

# .\deploy-azure-staticwebapp.ps1 -PublishToken "96ae2f02b860bdc549c00e5a640ed65204506f871d9aeb7696cfd39b67c5c52907-da27e6c6-8b38-4eff-a08a-165690159c0800315190640da303"

# .\deploy-azure-staticwebapp.ps1 -PublishToken "781b389cea3bb044d976f523b5ac8834aa4bda13dfdc1a40c4ce73696d73a8bd07-17e1c470-c5ce-4674-b331-8f98bffac2d300318130074b4203"

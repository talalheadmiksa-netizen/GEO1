<#
Upload-only deployment script for NajmWeb Static Web App
Run from repository root (PowerShell)

Usage examples:
  # Use PUBLISH_TOKEN env var if available
  .\deploy-azure-staticwebapp.ps1

  # Or pass token explicitly
  .\deploy-azure-staticwebapp.ps1 -PublishToken "<token>" -ResourceGroup "rg" -StaticAppName "NajmWeb"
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

Write-Host "Starting upload-only deployment script for Azure Static Web App..."

if (-not $PublishToken) {
    Write-Host "No publish token provided via -PublishToken or PUBLISH_TOKEN environment variable."
    $ans = Read-Host "Do you want to enter a token now? (y/N)"
    if ($ans -ne 'y' -and $ans -ne 'Y') {
        Exit-WithError "Publish token is required. Set PUBLISH_TOKEN or pass -PublishToken."
    }
    $PublishToken = Read-Host "Enter publish token"
}

# Ensure Azure CLI available
try {
    & az --version > $null 2>&1
} catch {
    Exit-WithError "Azure CLI not found. Install Azure CLI: https://aka.ms/InstallAzureCli"
}

# Ensure logged in
az account show > $null 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "Not logged into Azure CLI. Opening browser for az login..."
    az login
    if ($LASTEXITCODE -ne 0) { Exit-WithError "az login failed" }
}

# Ensure staticwebapp extension available
$ext = az extension show --name staticwebapp 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Adding Azure CLI extension 'staticwebapp'..."
    az extension add --name staticwebapp 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) { Write-Warning "Failed to install staticwebapp extension; continuing in case the command is available." }
}

# Verify source folder
if (-not (Test-Path $SourceFolder)) { Exit-WithError "Source folder '$SourceFolder' not found. Run this from the repository root." }

# Build Angular app
Push-Location $SourceFolder
Write-Host "Installing npm dependencies and building Angular app (project: $AngularProject, configuration: $Configuration)..."

npm ci
if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'npm ci failed' }

# Prefer npm run build so user scripts (if present) are used, but fall back to npx ng build
npm run build -- --project $AngularProject --configuration $Configuration
if ($LASTEXITCODE -ne 0) {
    Write-Host "Explicit npm build failed; attempting fallback: npx ng build $AngularProject --configuration $Configuration"
    npx ng build $AngularProject --configuration $Configuration
    if ($LASTEXITCODE -ne 0) { Pop-Location; Exit-WithError 'ng build failed' }
}
Pop-Location

# Locate dist output
$repoRoot = (Get-Location).Path
$distRoot = Join-Path $repoRoot $SourceFolder
$distRoot = Join-Path $distRoot 'dist'
if (-not (Test-Path $distRoot)) { Exit-WithError "No 'dist' directory found under '$SourceFolder'" }

# Try to find a folder that contains index.html (typical built SPA)
$indexFile = Get-ChildItem -Path $distRoot -Recurse -Filter 'index.html' -File -ErrorAction SilentlyContinue | Select-Object -First 1
if ($indexFile) {
    $absDist = $indexFile.Directory.FullName
} else {
    # Fallback to the first subdirectory under dist or dist itself
    $firstSub = Get-ChildItem -Directory -Path $distRoot -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($firstSub) { $absDist = $firstSub.FullName } else { $absDist = $distRoot }
}

# Prefer the explicit browser output folder if present (requested path)
$explicitDist = Join-Path $repoRoot 'najm-angular\dist\najm-geolocator-ui\browser'
if (Test-Path $explicitDist) {
    $absDist = $explicitDist
}

Write-Host "Resolved build output directory: $absDist"

# Upload
Write-Host "Uploading '$absDist' to Static Web App '$StaticAppName' in resource group '$ResourceGroup'..."

function Ensure-StaticWebAppUploadAvailable() {
    # Check whether the 'upload' command exists
    az staticwebapp upload --help > $null 2>&1
    if ($LASTEXITCODE -eq 0) { return $true }

    Write-Warning "'az staticwebapp upload' command not available. Attempting to install or update the 'staticwebapp' extension..."
    az extension add --name staticwebapp 2>$null | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Could not add extension; attempting to update existing extension..."
        az extension update --name staticwebapp 2>$null | Out-Null
    }

    # Re-check availability
    az staticwebapp upload --help > $null 2>&1
    if ($LASTEXITCODE -eq 0) { return $true }

    return $false
}

$uploadAvailable = Ensure-StaticWebAppUploadAvailable
if ($uploadAvailable) {
    az staticwebapp upload --name $StaticAppName --resource-group $ResourceGroup --source "$absDist" --token $PublishToken
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Upload succeeded. Check your site in the Azure portal or at: https://$StaticAppName.z22.web.core.windows.net/"
        exit 0
    } else {
        Exit-WithError "Upload failed. See errors above." $LASTEXITCODE
    }
} else {
    Write-Warning "'az staticwebapp upload' is unavailable. Falling back to the Static Web Apps CLI (npm package) via npx."
    Write-Host "Attempting: npx @azure/static-web-apps-cli deploy --app-location \"$absDist\" --app-name \"$StaticAppName\" --deployment-token \"(hidden)\""

    # Use npx to run the official Static Web Apps CLI as a fallback
    # Note: the exact CLI name may vary; '@azure/static-web-apps-cli' provides 'swa' which exposes 'deploy'
    npx @azure/static-web-apps-cli deploy --app-location "$absDist" --app-name "$StaticAppName" --deployment-token "$PublishToken"
    if ($LASTEXITCODE -eq 0) {
        Write-Host "Upload succeeded via Static Web Apps CLI. Check your site in the Azure portal or at: https://$StaticAppName.z22.web.core.windows.net/"
        exit 0
    } else {
        Exit-WithError "Fallback deploy via Static Web Apps CLI failed. Please install a recent Azure CLI with the 'staticwebapp' extension or install '@azure/static-web-apps-cli' locally and retry." $LASTEXITCODE
    }
}

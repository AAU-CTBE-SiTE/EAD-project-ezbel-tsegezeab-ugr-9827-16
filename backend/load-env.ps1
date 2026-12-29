<#
.SYNOPSIS
    Loads environment variables from backend/.env into the current PowerShell session.
.DESCRIPTION
    Reads KEY=VALUE entries from backend/.env (or a specified path), sets them in
    Process scope only, and prints loaded variable names without ever displaying values.
.EXAMPLE
    . .\backend\load-env.ps1
#>
[CmdletBinding()]
param(
    [string]$EnvFile
)

if ([string]::IsNullOrWhiteSpace($EnvFile)) {
    $scriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
    $EnvFile = Join-Path $scriptDir ".env"
}

if (-not (Test-Path -LiteralPath $EnvFile)) {
    throw "Environment file not found: $EnvFile. Copy backend\.env.example to backend\.env and populate local values."
}

$loadedNames = New-Object System.Collections.Generic.List[string]
$skippedCount = 0

foreach ($rawLine in [System.IO.File]::ReadAllLines($EnvFile)) {
    $line = $rawLine.Trim()
    if ([string]::IsNullOrWhiteSpace($line) -or $line.StartsWith("#")) {
        continue
    }

    $eqIndex = $line.IndexOf("=")
    if ($eqIndex -lt 1) {
        $skippedCount++
        continue
    }

    $name = $line.Substring(0, $eqIndex).Trim()
    $value = $line.Substring($eqIndex + 1).Trim()

    if ($name -notmatch '^[A-Za-z_][A-Za-z0-9_]*$') {
        $skippedCount++
        continue
    }

    # Strip matching surrounding single or double quotes if present
    if ($value.Length -ge 2) {
        if (($value.StartsWith('"') -and $value.EndsWith('"')) -or
            ($value.StartsWith("'") -and $value.EndsWith("'"))) {
            $value = $value.Substring(1, $value.Length - 2)
        }
    }

    [System.Environment]::SetEnvironmentVariable($name, $value, "Process")
    $loadedNames.Add($name)
}

Write-Host "Loaded $($loadedNames.Count) environment variable(s) from $EnvFile into current session (values hidden):"
foreach ($n in $loadedNames) {
    Write-Host "  - $n"
}
if ($skippedCount -gt 0) {
    Write-Warning "Skipped $skippedCount malformed line(s)."
}

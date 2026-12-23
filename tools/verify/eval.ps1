#requires -Version 7.0
param([Parameter(Mandatory = $true)][string]$Js)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$path = (Resolve-Path $Js).Path
$code = Get-Content -Raw -LiteralPath $path
& (Join-Path $PSScriptRoot 'wechat-mcp.ps1') -Tool automation_evaluate -Arguments @{
  project = $root
  action = 'evaluate'
  fnSource = "function(){`n$code`n}"
}